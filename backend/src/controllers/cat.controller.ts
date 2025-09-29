import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import prisma from '../utils/database';
import { catCreateSchema } from '../schemas/cat';

export const createCatPlan = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const lecturerId = req.user.userId;
    const parsedData = catCreateSchema.safeParse(req.body);
    
    if (!parsedData.success) {
      return res.status(400).json({ message: 'Invalid input data', errors: parsedData.error.issues });
    }

    const { courseId, classId, title, description, maxMarks, dueDate } = parsedData.data;

    // Verify the lecturer is assigned to this course and class
    const assignment = await prisma.courseAssignment.findFirst({
      where: {
        courseId,
        classId,
        lecturerId
      }
    });

    if (!assignment) {
      return res.status(403).json({ message: 'You are not assigned to teach this course for the selected class' });
    }

    const catPlan = await prisma.cATPlan.create({
      data: {
        courseId,
        classId,
        lecturerId,
        title,
        description,
        maxMarks,
        dueDate: new Date(dueDate),
        status: 'PENDING' // Needs HOD approval
      },
      include: {
        course: { select: { courseCode: true, courseName: true } },
        class: { select: { name: true } },
        lecturer: { select: { fullName: true } }
      }
    });

    res.status(201).json({
      message: 'CAT plan created successfully. Waiting for HOD approval.',
      catPlan,
    });
  } catch (error) {
    console.error('Create CAT plan error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getLecturerCatPlans = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const lecturerId = req.user.userId;

    const catPlans = await prisma.cATPlan.findMany({
      where: { lecturerId },
      include: {
        course: { select: { courseCode: true, courseName: true } },
        class: { select: { name: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(catPlans);
  } catch (error) {
    console.error('Get CAT plans error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getPendingCatPlans = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const departmentId = req.user.departmentId;

    const pendingCatPlans = await prisma.cATPlan.findMany({
      where: {
        status: 'PENDING',
        course: { departmentId }
      },
      include: {
        course: { select: { courseCode: true, courseName: true } },
        class: { select: { name: true } },
        lecturer: { select: { fullName: true, email: true } }
      },
      orderBy: { createdAt: 'asc' }
    });

    res.json(pendingCatPlans);
  } catch (error) {
    console.error('Get pending CAT plans error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const approveCatPlan = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const catPlanId = parseInt(req.params.id);
    const departmentId = req.user.departmentId;

    if (isNaN(catPlanId)) {
      return res.status(400).json({ message: 'Invalid CAT plan ID' });
    }

    const catPlan = await prisma.cATPlan.findUnique({
      where: { id: catPlanId },
      include: { course: true }
    });

    if (!catPlan) {
      return res.status(404).json({ message: 'CAT plan not found' });
    }

    if (catPlan.course.departmentId !== departmentId) {
      return res.status(403).json({ message: 'Access denied to CAT plans from other departments' });
    }

    const updatedCatPlan = await prisma.cATPlan.update({
      where: { id: catPlanId },
      data: { status: 'APPROVED' },
      include: {
        course: { select: { courseCode: true } },
        class: { select: { name: true } },
        lecturer: { select: { fullName: true } }
      }
    });

    res.json({
      message: 'CAT plan approved successfully',
      catPlan: updatedCatPlan,
    });
  } catch (error) {
    console.error('Approve CAT plan error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};