const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const formattedDate =
      date instanceof Date ? date.toISOString().split('T')[0] : String(date || '');

    console.log(
      `[REMINDER] start | ${new Date().toISOString()} | Appointment ${appointmentNo} with ${doctorName} on ${formattedDate} at ${timeSlot}`
    );

    await delay(2000);

    console.log(
      `[REMINDER] done | ${new Date().toISOString()} | SMS reminder sent for ${appointmentNo}`
    );
  } catch (err) {
    console.error(`[REMINDER] error | ${new Date().toISOString()} |`, err.message);
  }
});

appointmentEvents.on('error', (err) => {
  console.error(`[REMINDER] emitter error | ${new Date().toISOString()} |`, err.message);
});

module.exports = appointmentEvents;
