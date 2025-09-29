// backend/src/controllers/lecturer.controller.ts
import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import prisma from '../utils/database';
import { lecturerCreateSchema } from '../schemas/user';
import { hashPassword } from '../utils/auth';

export const getDepartmentLecturers = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const departmentId = req.user.departmentId!;

    const lecturers = await prisma.user.findMany({
      where: { 
        role: 'LECTURER',
        departmentId 
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        createdAt: true,
        taughtCourses: {
          include: {
            course: { select: { courseCode: true, courseName: true } },
            class: { select: { name: true } }
          }
        }
      },
      orderBy: { fullName: 'asc' }
    });

    res.json(lecturers);
  } catch (error) {
    console.error('Get lecturers error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const createLecturer = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const departmentId = req.user.departmentId!;
    const parsedData = lecturerCreateSchema.safeParse(req.body);
    
    if (!parsedData.success) {
      return res.status(400).json({ message: 'Invalid input data', errors: parsedData.error.issues });
    }

    const { username, password, fullName, email } = parsedData.data;

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ username }, { email }] },
    });

    if (existingUser) {
      return res.status(409).json({ message: 'User with this username or email already exists' });
    }

    // Create lecturer in HOD's department
    const lecturer = await prisma.user.create({
      data: {
        username,
        password: await hashPassword(password), // Hash the password
        fullName,
        email,
        role: 'LECTURER',
        departmentId,
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        role: true,
        createdAt: true
      }
    });

    res.status(201).json({
      message: 'Lecturer created successfully',
      lecturer,
    });
  } catch (error) {
    console.error('Create lecturer error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getAvailableLecturers = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const departmentId = req.user.departmentId!;

    const lecturers = await prisma.user.findMany({
      where: { 
        role: 'LECTURER',
        departmentId 
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        _count: {
          select: { taughtCourses: true }
        }
      },
      orderBy: { fullName: 'asc' }
    });

    res.json(lecturers);
  } catch (error) {
    console.error('Get available lecturers error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};