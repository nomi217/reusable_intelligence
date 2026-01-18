import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * GET /api/students/[studentId]/progress
 *
 * SINGLE SOURCE OF TRUTH for student progress.
 * Calculates overall mastery from Assignment table data.
 * Used by both teacher sidebar AND center panel.
 *
 * Returns:
 * - overallMastery: weighted average based on completion and scores
 * - breakdown: per-category progress (practice MCQ, code lab, assignment MCQ, assignment code)
 * - stats: raw counts for display
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
) {
  try {
    const { studentId } = await params

    // Fetch ALL assignments for this student
    const assignments = await prisma.assignment.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' }
    })

    // Calculate stats
    const totalAssigned = assignments.length
    const completed = assignments.filter(a => a.completed)
    const totalCompleted = completed.length
    const totalPending = totalAssigned - totalCompleted
    const reviewed = assignments.filter(a => a.reviewed).length

    // Calculate average score from completed assignments
    const avgScore = totalCompleted > 0
      ? Math.round(completed.reduce((sum, a) => sum + (a.score || 0), 0) / totalCompleted)
      : 0

    // Calculate completion rate
    const completionRate = totalAssigned > 0
      ? Math.round((totalCompleted / totalAssigned) * 100)
      : 0

    // Breakdown by type
    const mcqAssignments = assignments.filter(a => a.type === 'mcq' || !a.type)
    const codeAssignments = assignments.filter(a => a.type === 'coding')

    const mcqCompleted = mcqAssignments.filter(a => a.completed)
    const codeCompleted = codeAssignments.filter(a => a.completed)

    const mcqAvgScore = mcqCompleted.length > 0
      ? Math.round(mcqCompleted.reduce((sum, a) => sum + (a.score || 0), 0) / mcqCompleted.length)
      : 0

    const codeAvgScore = codeCompleted.length > 0
      ? Math.round(codeCompleted.reduce((sum, a) => sum + (a.score || 0), 0) / codeCompleted.length)
      : 0

    // Calculate overall mastery (weighted formula)
    // Weight: 40% completion rate + 60% average score
    const overallMastery = Math.round(
      (completionRate * 0.4) + (avgScore * 0.6)
    )

    // Breakdown percentages (for progress bars)
    // Practice MCQ and Code Lab come from student's self-study (we don't have this data)
    // Assignment MCQ and Code come from teacher assignments
    const breakdown = {
      practiceMCQ: 0,  // Would need student localStorage sync
      codeLab: 0,      // Would need student localStorage sync
      assignmentMCQ: mcqCompleted.length > 0
        ? Math.round((mcqCompleted.length / Math.max(mcqAssignments.length, 1)) * mcqAvgScore / 100 * 100)
        : 0,
      assignmentCode: codeCompleted.length > 0
        ? Math.round((codeCompleted.length / Math.max(codeAssignments.length, 1)) * codeAvgScore / 100 * 100)
        : 0
    }

    // Also try to get synced mastery data from StudentMastery table (if student has synced)
    let syncedMastery = null
    try {
      syncedMastery = await prisma.studentMastery.findUnique({
        where: { studentId }
      })
    } catch (e) {
      // Table might not exist yet
    }

    // If we have synced data from student dashboard, use it as source of truth
    // This ensures teacher dashboard shows EXACTLY what student dashboard shows
    // Only use synced data if: it exists AND (has real value OR no assignments to calculate from)
    const hasSyncedData = syncedMastery && (syncedMastery.overallMastery > 0 || syncedMastery.practiceMCQ > 0 || syncedMastery.codeLab > 0)
    const shouldUseSynced = hasSyncedData || (syncedMastery && totalAssigned === 0)

    console.log(`[Progress API] ${studentId}: synced=${syncedMastery?.overallMastery || 'null'}, calculated=${overallMastery}, useSynced=${shouldUseSynced}`)

    if (shouldUseSynced && syncedMastery) {
      const syncedOverall = syncedMastery.overallMastery
      console.log(`[Progress API] Using synced mastery for ${studentId}: ${syncedOverall}% (calculated was ${overallMastery}%)`)

      return NextResponse.json({
        success: true,
        studentId,
        overallMastery: syncedOverall,
        breakdown: {
          practiceMCQ: syncedMastery.practiceMCQ || 0,
          codeLab: syncedMastery.codeLab || 0,
          assignmentMCQ: syncedMastery.assignmentMCQ || 0,
          assignmentCode: syncedMastery.assignmentCode || 0
        },
        // Per-topic scores for teacher dashboard display (same as student sees)
        topicScores: syncedMastery.topicScores || {},
        stats: {
          totalAssigned,
          totalCompleted,
          totalPending,
          reviewed,
          avgScore,
          completionRate
        },
        source: 'synced'
      })
    }

    return NextResponse.json({
      success: true,
      studentId,
      overallMastery,
      breakdown,
      topicScores: {},  // No synced data available
      stats: {
        totalAssigned,
        totalCompleted,
        totalPending,
        reviewed,
        avgScore,
        completionRate
      },
      source: 'calculated'
    })

  } catch (error: any) {
    console.error('Get student progress error:', error)
    return NextResponse.json(
      { success: false, error: error.message, overallMastery: 0 },
      { status: 500 }
    )
  }
}
