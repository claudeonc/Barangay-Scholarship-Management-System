const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixNotifs() {
  try {
    const notifs = await prisma.notification.findMany({
      where: {
        message: {
          contains: 'undefined undefined'
        }
      }
    });

    for (const notif of notifs) {
      // Replace "undefined undefined" with "the Admin" or try to find the email
      let newMessage = notif.message.replace('undefined undefined', 'the Admin');
      await prisma.notification.update({
        where: { id: notif.id },
        data: { message: newMessage }
      });
    }

    console.log(`Fixed ${notifs.length} old notifications.`);
  } catch (err) {
    console.error(err);
  } finally {
    await prisma.$disconnect();
  }
}

fixNotifs();
