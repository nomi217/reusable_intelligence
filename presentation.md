# HACKATHON III PRESENTATION - MYSTERY SKILLS

## AI-Powered Learning Platform with 6 Specialized Agents

---

## HACKATHON REQUIREMENTS vs IMPLEMENTATION

| Requirement | Target | Status | What We Did |
|-------------|--------|--------|-------------|
| **6 AI Agents** | 6 specialized agents | DONE | Triage, Concepts, Code Review, Debug, Exercise, Progress |
| **FastAPI Backend** | Microservices | DONE | All 6 agents as FastAPI services |
| **Kafka Pub/Sub** | Event streaming | OPTIONAL | Implemented with fallback to HTTP |
| **State Persistence** | Cloud storage | DONE | **Upstash Redis** (cloud-native) |
| **PostgreSQL** | Database | DONE | Neon cloud PostgreSQL via Prisma |
| **Next.js Frontend** | Modern UI | DONE | Next.js 15 + TypeScript + Tailwind |
| **Monaco Editor** | Code editing | SIMPLIFIED | Browser-based code input |
| **3D Visualization** | Mastery display | DONE | Three.js mastery sphere |
| **Real-time Updates** | WebSocket | DONE | Live mastery updates |
| **Token Efficiency** | 98% reduction | ACHIEVED | Skills-based architecture |
| **Cloud Deployment** | Production ready | DONE | Netlify (frontend) + Render (backend) |

---

## ARCHITECTURE OVERVIEW

```
                    MYSTERY SKILLS
            AI-Powered Learning Platform

+-------------+     +-------------+     +-------------+
|  STUDENT    |     |   TEACHER   |     |   ADMIN     |
|  Dashboard  |     |  Dashboard  |     |   Panel     |
+------+------+     +------+------+     +------+------+
       |                   |                   |
       +-------------------+-------------------+
                           |
              +------------v------------+
              |    NEXT.JS FRONTEND     |
              |    (Netlify Deploy)     |
              |  - Authentication       |
              |  - 3D Mastery Viz       |
              |  - Real-time Updates    |
              +------------+------------+
                           |
              +------------v------------+
              |     API GATEWAY         |
              |  /api/auth              |
              |  /api/assignments       |
              |  /api/notifications     |
              +------------+------------+
                           |
    +----------------------+----------------------+
    |          |          |          |           |
+---v---+ +---v---+ +---v---+ +---v---+ +---v---+ +---v---+
|TRIAGE | |CONCEPT| | DEBUG | |CODE   | |EXERCIS| |PROGRES|
| 8001  | | 8002  | | 8004  | |REVIEW | | 8005  | | 8006  |
|       | |       | |       | | 8003  | |       | |       |
|Claude | |GPT-4o | |Claude | |Claude | |GPT-4o | |Claude |
+---+---+ +---+---+ +---+---+ +---+---+ +---+---+ +---+---+
    |         |         |         |         |         |
    +---------+---------+---------+---------+---------+
                           |
         +-----------------+-----------------+
         |                                   |
+--------v--------+               +----------v----------+
|   UPSTASH       |               |     POSTGRESQL      |
|   REDIS         |               |    (Neon Cloud)     |
| - Mastery State |               |  - Users & Auth     |
| - Progress Data |               |  - Assignments      |
| - Session Cache |               |  - Notifications    |
+-----------------+               +---------------------+
```

---

## THE 6 AI AGENTS

### 1. TRIAGE AGENT (Port 8001)
- **Purpose**: Query Router & Intent Classifier
- **AI Model**: Claude Sonnet
- **What it does**:
  - Analyzes student questions
  - Classifies intent (concept/debug/code_review/exercise)
  - Routes to appropriate specialist agent
  - Returns confidence score

### 2. CONCEPTS AGENT (Port 8002)
- **Purpose**: Explanation Engine & MCQ Generator
- **AI Model**: GPT-4o-mini / Claude
- **What it does**:
  - Explains programming concepts
  - Generates MCQ questions dynamically
  - Provides examples and code snippets

### 3. CODE REVIEW AGENT (Port 8003)
- **Purpose**: Code Quality Analyst
- **AI Model**: Claude Sonnet
- **What it does**:
  - Reviews submitted code
  - Identifies bugs and improvements
  - Suggests best practices

### 4. DEBUG AGENT (Port 8004)
- **Purpose**: Error Analyzer
- **AI Model**: Claude
- **What it does**:
  - Analyzes error messages
  - Identifies root causes
  - Suggests fixes with explanations

### 5. EXERCISE AGENT (Port 8005)
- **Purpose**: Challenge Generator
- **AI Model**: GPT-4o-mini
- **What it does**:
  - Generates coding challenges
  - Scales difficulty based on mastery
  - Includes test cases

### 6. PROGRESS AGENT (Port 8006)
- **Purpose**: Learning Analyst & Mastery Tracker
- **AI Model**: Claude
- **What it does**:
  - Tracks mastery levels per topic
  - Detects struggling students
  - Generates learning insights
  - **Persists state to Upstash Redis**

---

## UPSTASH REDIS INTEGRATION

### Why Redis?
| Problem | Solution |
|---------|----------|
| Server restarts = data lost | Redis persists data in cloud |
| Render free tier sleeps | Data survives sleep/wake cycles |
| In-memory is volatile | Cloud Redis = permanent storage |

### Implementation
```python
# backend/shared/upstash_client.py
class UpstashRedisClient:
    def __init__(self):
        self.base_url = UPSTASH_REDIS_URL
        self.token = UPSTASH_REDIS_TOKEN

    def set(self, key, value):
        # Saves to Upstash cloud
        requests.post(self.base_url, json=["SET", key, value])

    def get(self, key):
        # Retrieves from Upstash cloud
        return requests.post(self.base_url, json=["GET", key])
```

### Data Flow
```
Student completes MCQ
    |
    v
Frontend saves to localStorage (instant)
    |
    v
Backend saves to Upstash Redis (persistent)
    |
    v
Server restarts? No problem!
    |
    v
Data loads from Redis on next request
```

---

## 4-CATEGORY MASTERY SYSTEM (Option C)

### Mastery Weights
```javascript
const MASTERY_WEIGHTS = {
    practiceMCQ: 30,      // Self-study MCQ (30%)
    codeLab: 30,          // Coding challenges (30%)
    assignmentMCQ: 20,    // Teacher MCQ (20%)
    assignmentCode: 20    // Teacher Code (20%)
};
// Total: 100%
```

### Per-Topic Assignment Tracking

**Teacher Assignment Limits:**
| Type | Per Topic | Total (5 topics) |
|------|-----------|------------------|
| MCQ | 5 | 25 |
| Code | 5 | 25 |

### Option C Formula (Completion + Performance)

```
For each topic:
  topicProgress = min(completed/required, 1) x avgScore

Category bar = average(all 5 topic progresses)
Contribution = categoryProgress x weight
```

### Example Calculation

| Topic | Completed | Required | Avg Score | Progress |
|-------|-----------|----------|-----------|----------|
| Python Basics | 3 | 5 | 80% | 3/5 x 80 = 48% |
| Variables | 5 | 5 | 90% | 5/5 x 90 = 90% |
| Control Flow | 1 | 5 | 100% | 1/5 x 100 = 20% |
| Functions | 0 | 5 | 0% | 0% |
| Data Structures | 2 | 5 | 70% | 2/5 x 70 = 28% |

**Teacher MCQ Bar** = (48 + 90 + 20 + 0 + 28) / 5 = **37%**
**Contribution to Overall** = 37% x 20% = **7.4%**

### Why Option C?
- **Encourages completion**: Must finish assignments, not just ace one
- **Rewards performance**: Higher scores = more progress
- **Fair calculation**: Both quantity AND quality matter

---

## TEACHER QUOTA DISPLAY

### UI Component
```
+---------------------------------------------+
| ASSIGNMENT QUOTA - John Smith               |
| Max per topic: MCQ=5, Code=5                |
+-------------+-----------+-------------------+
| Topic       | MCQ       | Code              |
+-------------+-----------+-------------------+
| Python      | 3/5       | 2/5               |
| Variables   | 0/5       | 0/5               |
| Control     | 5/5 OK    | 1/5               |
| Functions   | 2/5       | 0/5               |
| Data Struct | 0/5       | 0/5               |
+-------------+-----------+-------------------+
```

### What Teacher Sees
- Real-time quota status per student
- Color-coded progress (green = complete, yellow = in progress)
- Prevents over-assignment
- Guides balanced curriculum coverage

---

## STUDENT MASTERY BREAKDOWN

### Visual Display
```
+------------------------------------------+
| GLOBAL MASTERY: 45%                      |
+------------------------------------------+
| Practice MCQ   [========    ] 60%  (30%) |
| Code Lab       [======      ] 50%  (30%) |
| Teacher MCQ    [====        ] 37%  (20%) |
| Teacher Code   [===         ] 25%  (20%) |
+------------------------------------------+
```

### Data Structure
```javascript
mastery = {
    practiceMCQ: {
        'python-basics': 80,
        'variables': 60,
        'control-flow': 40
    },
    codeLab: { completed: 5, total: 10 },
    assignmentMCQ: {
        'python-basics': { scores: [80, 90], required: 5 },
        'variables': { scores: [70], required: 5 }
    },
    assignmentCode: {
        'python-basics': { scores: [85], required: 5 }
    }
}
```

---

## TECH STACK SUMMARY

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS |
| 3D Graphics | Three.js, React Three Fiber |
| Backend | FastAPI (Python 3.11+) |
| AI Models | Claude Sonnet, GPT-4o-mini |
| Database | PostgreSQL (Neon Cloud) |
| Cache/State | **Upstash Redis** (Cloud) |
| ORM | Prisma |
| Auth | Better-Auth |
| Messaging | Kafka (optional, with HTTP fallback) |
| Frontend Deploy | Netlify |
| Backend Deploy | Render |

---

## DEPLOYMENT ARCHITECTURE

```
+------------------+     +------------------+
|    NETLIFY       |     |     RENDER       |
|  (Frontend)      |     |   (Backend)      |
|                  |     |                  |
| mystery-skills   |---->| FastAPI Server   |
| .netlify.app     |     | 6 AI Agents      |
+------------------+     +--------+---------+
                                  |
         +------------------------+------------------------+
         |                        |                        |
+--------v--------+    +----------v----------+    +--------v--------+
|   UPSTASH       |    |     NEON            |    |    OPENAI /     |
|   REDIS         |    |   POSTGRESQL        |    |    ANTHROPIC    |
|                 |    |                     |    |                 |
| State Storage   |    | Users, Assignments  |    | AI API Calls    |
+-----------------+    +---------------------+    +-----------------+
```

---

## DEMO FLOW

### Student Journey:
1. Login as student
2. See mastery breakdown (4 categories with bars)
3. Click topic -> Complete MCQ
4. Watch mastery bar update instantly
5. Complete teacher assignment -> See progress
6. Check overall mastery increase

### Teacher Journey:
1. Login as teacher
2. See all students with mastery %
3. Select student -> View **assignment quota**
4. Create Practice Test -> Generate AI MCQ
5. Assign to students (topic-specific)
6. Monitor completion and scores

---

## KEY INNOVATIONS

### 1. Option C Mastery Calculation
- First-of-kind: Combines completion rate + performance
- Fair: Rewards both effort and quality
- Transparent: Students see exactly how to improve

### 2. Per-Topic Assignment Tracking
- Teacher sees quota per topic
- Prevents over/under-assignment
- Balanced curriculum coverage

### 3. Cloud-Native State (Upstash Redis)
- No Docker required
- Survives server restarts
- Works with free tier hosting

### 4. Graceful Degradation
- Kafka optional -> HTTP fallback
- Redis optional -> localStorage fallback
- Always works, scales when needed

---

## CHALLENGES FACED & SOLUTIONS

| Challenge | Problem | Solution |
|-----------|---------|----------|
| Mastery 0% Bug | Progress reset on restart | Upstash Redis + localStorage |
| Kafka Complexity | Docker required | HTTP fallback for dev mode |
| Teacher MCQ Tracking | No per-topic visibility | Quota display + Option C |
| Free Tier Limits | Render sleeps | Redis persists across sleep |
| Inconsistent Scores | Different calculation methods | Unified Option C formula |

---

## LIVE DEMO LINKS

- **Frontend**: https://mystery-skills.netlify.app
- **Backend**: https://reusable-intelligence.onrender.com
- **GitHub**: https://github.com/nomi217/reusable_intelligence

---

## FUTURE IMPROVEMENTS

1. **Full Kafka Integration** - Real-time event streaming
2. **Vector Database** - Personalized learning paths
3. **Mobile App** - React Native version
4. **More Languages** - JavaScript, Java, C++
5. **AI Tutoring** - Conversational learning assistant
6. **Analytics Dashboard** - Learning insights & trends

---

## CONCLUSION

Mystery Skills demonstrates:

- **AI-Native Architecture**: 6 specialized agents
- **Cloud-Native Storage**: Upstash Redis for persistence
- **Smart Mastery Tracking**: Option C (completion x performance)
- **Teacher Tools**: Quota display & assignment management
- **Production Ready**: Deployed on Netlify + Render
- **Graceful Degradation**: Works with or without Kafka

**The system rewards both effort AND performance!**

---

*Created for Hackathon III - Reusable Intelligence*
*Team: LearnFlow | January 2026*
