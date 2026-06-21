const prisma = require('../config/db');

const getAnnouncements = async (req, res) => {
  try {
    const announcements = await prisma.announcement.findMany({
      orderBy: [
        { orderIndex: 'asc' },
        { createdAt: 'desc' }
      ]
    });
    res.status(200).json(announcements);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

const createAnnouncement = async (req, res) => {
  try {
    const { title, message, visibleTo, expiresAt, scholarshipId } = req.body;
    
    // Admins must assign announcements to their scholarships
    if (req.user.role === 'ADMIN') {
      if (!scholarshipId) {
        return res.status(400).json({ message: 'Admins must select a scholarship for the announcement' });
      }
      const schol = await prisma.scholarship.findUnique({ where: { id: parseInt(scholarshipId) }});
      if (!schol || schol.adminId !== req.user.id) {
        return res.status(403).json({ message: 'You can only create announcements for your own scholarships' });
      }
    }

    const announcement = await prisma.announcement.create({
      data: {
        title,
        message,
        visibleTo: visibleTo || 'ALL',
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        scholarshipId: scholarshipId ? parseInt(scholarshipId) : null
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
    const { title, message, visibleTo, expiresAt, scholarshipId } = req.body;
    
    const existing = await prisma.announcement.findUnique({
      where: { id: parseInt(id) },
      include: { scholarship: true }
    });
    
    if (!existing) return res.status(404).json({ message: 'Announcement not found' });

    if (req.user.role === 'ADMIN') {
      // Must own the current scholarship of the announcement
      if (existing.scholarship && existing.scholarship.adminId !== req.user.id) {
        return res.status(403).json({ message: 'Not authorized to edit this announcement' });
      }
      // If they are trying to change it to another scholarship
      if (scholarshipId && parseInt(scholarshipId) !== existing.scholarshipId) {
        const targetSchol = await prisma.scholarship.findUnique({ where: { id: parseInt(scholarshipId) }});
        if (!targetSchol || targetSchol.adminId !== req.user.id) {
          return res.status(403).json({ message: 'Not authorized to move announcement to this scholarship' });
        }
      }
    }

    const announcement = await prisma.announcement.update({
      where: { id: parseInt(id) },
      data: {
        title,
        message,
        visibleTo: visibleTo || 'ALL',
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        scholarshipId: scholarshipId ? parseInt(scholarshipId) : existing.scholarshipId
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
    
    const existing = await prisma.announcement.findUnique({
      where: { id: parseInt(id) },
      include: { scholarship: true }
    });
    
    if (!existing) return res.status(404).json({ message: 'Announcement not found' });

    if (req.user.role === 'ADMIN') {
      if (!existing.scholarship || existing.scholarship.adminId !== req.user.id) {
        return res.status(403).json({ message: 'Not authorized to delete this announcement' });
      }
    }

    await prisma.announcement.delete({
      where: { id: parseInt(id) }
    });
    res.status(200).json({ message: 'Announcement deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to delete announcement' });
  }
};

const reorderAnnouncements = async (req, res) => {
  try {
    const { orderedIds } = req.body;
    // orderedIds is an array of announcement IDs in the desired order
    if (req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ message: 'Only Super Admin can reorder announcements' });
    }

    // Execute updates in a transaction
    const updates = orderedIds.map((id, index) => {
      return prisma.announcement.update({
        where: { id: parseInt(id) },
        data: { orderIndex: index }
      });
    });

    await prisma.$transaction(updates);

    res.status(200).json({ message: 'Announcements reordered successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to reorder announcements' });
  }
};

module.exports = {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  reorderAnnouncements
};
