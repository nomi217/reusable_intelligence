import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// GET mastery for a student (used by teacher dashboard)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
) {
  try {
    const { studentId } = await params

    const mastery = await prisma.studentMastery.findUnique({
      where: { studentId }
    })

    if (!mastery) {
      // Return default 0% if no mastery record exists
      return NextResponse.json({
        success: true,
        studentId,
        overallMastery: 0,
        breakdown: {
          practiceMCQ: 0,
          codeLab: 0,
          assignmentMCQ: 0,
          assignmentCode: 0
        },
        topicScores: {}
      })
    }

    return NextResponse.json({
      success: true,
      studentId,
      overallMastery: mastery.overallMastery,
      breakdown: {
        practiceMCQ: mastery.practiceMCQ,
        codeLab: mastery.codeLab,
        assignmentMCQ: mastery.assignmentMCQ,
        assignmentCode: mastery.assignmentCode
      },
      topicScores: mastery.topicScores || {}
    })
  } catch (error: any) {
    console.error('Get mastery error:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}

// POST/PUT mastery for a student (used by student dashboard to sync)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
) {
  try {
    const { studentId } = await params
    const body = await request.json()

    const { overallMastery, breakdown, topicScores } = body

    // Upsert - create if not exists, update if exists
    const mastery = await prisma.studentMastery.upsert({
      where: { studentId },
      update: {
        overallMastery: overallMastery || 0,
        practiceMCQ: breakdown?.practiceMCQ || 0,
        codeLab: breakdown?.codeLab || 0,
        assignmentMCQ: breakdown?.assignmentMCQ || 0,
        assignmentCode: breakdown?.assignmentCode || 0,
        topicScores: topicScores || {}
      },
      create: {
        studentId,
        overallMastery: overallMastery || 0,
        practiceMCQ: breakdown?.practiceMCQ || 0,
        codeLab: breakdown?.codeLab || 0,
        assignmentMCQ: breakdown?.assignmentMCQ || 0,
        assignmentCode: breakdown?.assignmentCode || 0,
        topicScores: topicScores || {}
      }
    })

    console.log(`[Mastery API] Synced for ${studentId}: ${overallMastery}% with topics:`, topicScores)

    return NextResponse.json({
      success: true,
      studentId,
      overallMastery: mastery.overallMastery,
      synced: true
    })
  } catch (error: any) {
    console.error('Sync mastery error:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
