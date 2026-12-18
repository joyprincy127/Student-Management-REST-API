const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const Student = require('../models/Student');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Protect all student routes with JWT authentication
router.use(authMiddleware);

const checkValidation = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  return null;
};

const marksValidation = [
  body('marks').optional().isArray().withMessage('Marks must be an array'),
  body('marks.*.subject')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Each mark entry must have a subject'),
  body('marks.*.score')
    .optional()
    .isNumeric()
    .withMessage('Score must be a number')
    .custom((val) => val >= 0 && val <= 100)
    .withMessage('Score must be between 0 and 100'),
];

// GET /api/students - Fetch all students with pagination, search, and sorting
router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be >= 1'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100'),
  ],
  async (req, res, next) => {
    try {
      const validationError = checkValidation(req, res);
      if (validationError) return validationError;

      const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
      const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
      const skip = (page - 1) * limit;
      const search = (req.query.search || '').trim();
      const sortParam = (req.query.sort || '-createdAt').trim();

      const filter = {};
      if (search) {
        const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [
          { name: regex },
          { rollNumber: regex },
          { email: regex },
        ];
      }

      const total = await Student.countDocuments(filter);
      const totalPages = Math.max(Math.ceil(total / limit), 1);

      let students;
      if (sortParam === 'marks' || sortParam === '-marks' || sortParam === 'marks_asc') {
        const sortDirection = sortParam === 'marks_asc' ? 1 : -1;
        students = await Student.aggregate([
          { $match: filter },
          {
            $addFields: {
              averageScore: {
                $cond: [
                  { $gt: [{ $size: { $ifNull: ['$marks', []] } }, 0] },
                  { $avg: '$marks.score' },
                  0,
                ],
              },
            },
          },
          { $sort: { averageScore: sortDirection, createdAt: -1 } },
          { $skip: skip },
          { $limit: limit },
          { $project: { averageScore: 0 } },
        ]);
      } else {
        const allowedSorts = ['name', '-name', 'rollNumber', '-rollNumber', 'enrolledAt', '-enrolledAt', 'createdAt', '-createdAt'];
        const sortBy = allowedSorts.includes(sortParam) ? sortParam : '-createdAt';
        students = await Student.find(filter)
          .sort(sortBy)
          .skip(skip)
          .limit(limit);
      }

      return res.status(200).json({
        success: true,
        data: students,
        total,
        page,
        limit,
        totalPages,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/students/:id - Fetch one student
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid student ID format')],
  async (req, res, next) => {
    try {
      const validationError = checkValidation(req, res);
      if (validationError) return validationError;

      const student = await Student.findById(req.params.id);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found',
        });
      }

      return res.status(200).json({
        success: true,
        data: student,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/students - Create student
router.post(
  '/',
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('rollNumber').trim().notEmpty().withMessage('Roll number is required'),
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required')
      .isEmail()
      .withMessage('Valid email is required')
      .normalizeEmail(),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
    ...marksValidation,
  ],
  async (req, res, next) => {
    try {
      const validationError = checkValidation(req, res);
      if (validationError) return validationError;

      const { name, rollNumber, email, marks, enrolledAt, isActive } = req.body;

      const student = await Student.create({
        name,
        rollNumber,
        email,
        marks: marks || [],
        ...(enrolledAt ? { enrolledAt } : {}),
        ...(typeof isActive === 'boolean' ? { isActive } : {}),
      });

      return res.status(201).json({
        success: true,
        id: student._id,
        data: student,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/students/:id - Fully update student
router.put(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid student ID format'),
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('rollNumber').trim().notEmpty().withMessage('Roll number is required'),
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required')
      .isEmail()
      .withMessage('Valid email is required')
      .normalizeEmail(),
    body('isActive').isBoolean().withMessage('isActive boolean is required for full update'),
    ...marksValidation,
  ],
  async (req, res, next) => {
    try {
      const validationError = checkValidation(req, res);
      if (validationError) return validationError;

      const { name, rollNumber, email, marks, enrolledAt, isActive } = req.body;

      const updated = await Student.findByIdAndUpdate(
        req.params.id,
        {
          name,
          rollNumber,
          email,
          marks: marks || [],
          enrolledAt: enrolledAt || Date.now(),
          isActive,
        },
        { new: true, runValidators: true }
      );

      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Student not found',
        });
      }

      return res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/students/:id - Partially update student
router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid student ID format'),
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('rollNumber').optional().trim().notEmpty().withMessage('Roll number cannot be empty'),
    body('email').optional().trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
    ...marksValidation,
  ],
  async (req, res, next) => {
    try {
      const validationError = checkValidation(req, res);
      if (validationError) return validationError;

      const updates = {};
      const allowedFields = ['name', 'rollNumber', 'email', 'marks', 'enrolledAt', 'isActive'];
      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          updates[field] = req.body[field];
        }
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No valid fields provided for update',
        });
      }

      const patched = await Student.findByIdAndUpdate(
        req.params.id,
        { $set: updates },
        { new: true, runValidators: true }
      );

      if (!patched) {
        return res.status(404).json({
          success: false,
          message: 'Student not found',
        });
      }

      return res.status(200).json({
        success: true,
        data: patched,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/students/:id - Delete student
router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid student ID format')],
  async (req, res, next) => {
    try {
      const validationError = checkValidation(req, res);
      if (validationError) return validationError;

      const deleted = await Student.findByIdAndDelete(req.params.id);
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Student not found',
        });
      }

      return res.status(204).send();
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
