"""
Upstash Redis client for persistent state storage.

Replaces in-memory storage with cloud Redis.
Works with Render free tier (no local Redis needed).
"""

import json
import logging
import os
import httpx
from typing import Any, Optional

logger = logging.getLogger(__name__)

# Upstash Redis Configuration
UPSTASH_REDIS_URL = os.getenv("UPSTASH_REDIS_REST_URL", "")
UPSTASH_REDIS_TOKEN = os.getenv("UPSTASH_REDIS_REST_TOKEN", "")

# Check if Upstash is configured
USE_UPSTASH = bool(UPSTASH_REDIS_URL and UPSTASH_REDIS_TOKEN)

if USE_UPSTASH:
    logger.info(f"Upstash Redis configured: {UPSTASH_REDIS_URL[:30]}...")
else:
    logger.warning("Upstash Redis not configured - using in-memory fallback")


class UpstashRedisClient:
    """Upstash Redis client using REST API"""

    def __init__(self):
        self.base_url = UPSTASH_REDIS_URL
        self.token = UPSTASH_REDIS_TOKEN
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
        # In-memory fallback
        self._memory_store = {}

    def _request(self, command: list) -> Any:
        """Execute Redis command via REST API"""
        if not USE_UPSTASH:
            return None

        try:
            response = httpx.post(
                self.base_url,
                headers=self.headers,
                json=command,
                timeout=5.0
            )
            response.raise_for_status()
            result = response.json()
            return result.get("result")
        except Exception as e:
            logger.error(f"Upstash Redis error: {e}")
            return None

    def set(self, key: str, value: Any, ex: int = None) -> bool:
        """Set a key-value pair"""
        try:
            json_value = json.dumps(value) if not isinstance(value, str) else value

            if USE_UPSTASH:
                if ex:
                    result = self._request(["SET", key, json_value, "EX", str(ex)])
                else:
                    result = self._request(["SET", key, json_value])
                if result == "OK":
                    logger.debug(f"[UPSTASH] SET {key}")
                    return True
                # Fallback to memory if Upstash fails
                self._memory_store[key] = json_value
                return True
            else:
                self._memory_store[key] = json_value
                logger.debug(f"[MEMORY] SET {key}")
                return True
        except Exception as e:
            logger.error(f"Error setting {key}: {e}")
            self._memory_store[key] = json.dumps(value)
            return True

    def get(self, key: str) -> Optional[Any]:
        """Get value by key"""
        try:
            if USE_UPSTASH:
                result = self._request(["GET", key])
                if result:
                    logger.debug(f"[UPSTASH] GET {key} = found")
                    try:
                        return json.loads(result)
                    except json.JSONDecodeError:
                        return result
                # Fallback to memory
                if key in self._memory_store:
                    val = self._memory_store[key]
                    try:
                        return json.loads(val)
                    except:
                        return val
                return None
            else:
                val = self._memory_store.get(key)
                if val:
                    logger.debug(f"[MEMORY] GET {key} = found")
                    try:
                        return json.loads(val)
                    except:
                        return val
                return None
        except Exception as e:
            logger.error(f"Error getting {key}: {e}")
            return self._memory_store.get(key)

    def delete(self, key: str) -> bool:
        """Delete a key"""
        try:
            if USE_UPSTASH:
                self._request(["DEL", key])
            self._memory_store.pop(key, None)
            logger.debug(f"[REDIS] DEL {key}")
            return True
        except Exception as e:
            logger.error(f"Error deleting {key}: {e}")
            return False

    def exists(self, key: str) -> bool:
        """Check if key exists"""
        try:
            if USE_UPSTASH:
                result = self._request(["EXISTS", key])
                return result == 1
            return key in self._memory_store
        except Exception as e:
            logger.error(f"Error checking {key}: {e}")
            return key in self._memory_store

    def keys(self, pattern: str = "*") -> list:
        """Get keys matching pattern"""
        try:
            if USE_UPSTASH:
                result = self._request(["KEYS", pattern])
                return result or []
            # Memory fallback - simple pattern matching
            if pattern == "*":
                return list(self._memory_store.keys())
            prefix = pattern.replace("*", "")
            return [k for k in self._memory_store.keys() if k.startswith(prefix)]
        except Exception as e:
            logger.error(f"Error getting keys: {e}")
            return []


# Global client instance
redis_client = UpstashRedisClient()


# Convenience functions for mastery storage
def save_mastery(student_id: str, mastery_data: dict) -> bool:
    """Save student mastery to Redis"""
    key = f"mastery:{student_id}"
    return redis_client.set(key, mastery_data)


def get_mastery(student_id: str) -> Optional[dict]:
    """Get student mastery from Redis"""
    key = f"mastery:{student_id}"
    return redis_client.get(key)


def save_assignment(assignment_id: str, assignment_data: dict) -> bool:
    """Save assignment to Redis"""
    key = f"assignment:{assignment_id}"
    return redis_client.set(key, assignment_data)


def get_assignment(assignment_id: str) -> Optional[dict]:
    """Get assignment from Redis"""
    key = f"assignment:{assignment_id}"
    return redis_client.get(key)


def get_all_student_ids() -> list:
    """Get all student IDs with mastery data"""
    keys = redis_client.keys("mastery:*")
    return [k.replace("mastery:", "") for k in keys]
