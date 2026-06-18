const prisma = require('../config/db');

const getAnnouncements = async (req, res) => {
  try {
    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.status(200).json(announcements);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

const createAnnouncement = async (req, res) => {
  try {
    const { title, message, visibleTo, expiresAt } = req.body;
    const announcement = await prisma.announcement.create({
      data: {
        title,
        message,
        visibleTo: visibleTo || 'ALL',
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      }
    });
    res.status(201).json(announcement);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to create announcement' });
  }
};

const updateAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, message, visibleTo, expiresAt } = req.body;
    const announcement = await prisma.announcement.update({
      where: { id: parseInt(id) },
      data: {
        title,
        message,
        visibleTo: visibleTo || 'ALL',
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      }
    });
    res.status(200).json(announcement);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to update announcement' });
  }
};

const deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.announcement.delete({
      where: { id: parseInt(id) }
    });
    res.status(200).json({ message: 'Announcement deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to delete announcement' });
  }
};

module.exports = {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement
};
