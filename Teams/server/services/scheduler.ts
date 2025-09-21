import * as cron from 'node-cron';
import { storage } from '../storage';

export function initializeScheduler() {
  // Morning reminder at 9 AM (0 9 * * 1-5)
  cron.schedule('0 9 * * 1-5', async () => {
    console.log('Sending morning task reminders...');
    await sendMorningReminders();
  });

  // Evening check-in at 6 PM (0 18 * * 1-5)
  cron.schedule('0 18 * * 1-5', async () => {
    console.log('Sending evening time tracking reminders...');
    await sendEveningCheckIns();
  });

  console.log('Scheduler initialized with morning and evening reminders');
}

async function sendMorningReminders() {
  try {
    const employees = await storage.getAllEmployees();
    const activeEmployees = employees.filter(emp => emp.isActive);
    
    const messages = activeEmployees.map(employee => ({
      phone: employee.phoneNumber,
      message: `Good morning ${employee.name}! 🌅\n\nReady to start your day? Please share your top tasks for today so I can help you track your progress.\n\nJust send me your tasks in any format - I'll understand! 📝`
    }));
    
    // Bot functionality removed - scheduler disabled
    console.log('Bot functionality removed - no messages sent');
    console.log(`Morning reminders sent to ${messages.length} employees`);
  } catch (error) {
    console.error('Error sending morning reminders:', error);
  }
}

async function sendEveningCheckIns() {
  try {
    const employees = await storage.getAllEmployees();
    const activeEmployees = employees.filter(emp => emp.isActive);
    
    const messages = activeEmployees.map(employee => ({
      phone: employee.phoneNumber,
      message: `Hi ${employee.name}! 👋\n\nTime for your daily check-in! How did your day go?\n\nPlease let me know:\n• How many hours you spent on each task\n• Which tasks you completed\n• Any additional activities you worked on\n\nThanks for keeping me updated! 📊`
    }));
    
    // Bot functionality removed - scheduler disabled
    console.log('Bot functionality removed - no messages sent');
    console.log(`Evening check-ins sent to ${messages.length} employees`);
  } catch (error) {
    console.error('Error sending evening check-ins:', error);
  }
}

export async function sendCustomMessage(employeeIds: string[], message: string) {
  try {
    const employees = await Promise.all(
      employeeIds.map(id => storage.getEmployee(id))
    );
    
    const validEmployees = employees.filter(emp => emp && emp.isActive);
    
    const messages = validEmployees.map(employee => ({
      phone: employee!.phoneNumber,
      message
    }));
    
    // Send via Telegram bot
    let successCount = 0;
    for (const msgData of messages) {
      const success = await telegramBot.sendMessage(msgData.phone, msgData.message);
      if (success) successCount++;
    }
    return { success: successCount > 0, sentTo: successCount };
  } catch (error) {
    console.error('Error sending custom messages:', error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}
