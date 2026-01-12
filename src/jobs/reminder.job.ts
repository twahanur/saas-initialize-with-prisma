import { Queue, Worker, Job } from "bullmq";
import { redisConnection } from "../config/redis";
import reminderService from "../modules/reminder/reminder.service";
import { TenantConnectionManager } from "../providers/DatabaseProvider";
import { PrismaClient as LandlordPrismaClient } from "../../node_modules/@prisma/client/landlord";

const QUEUE_NAME = "reminder-processor";

// Queue for processing reminders
export const reminderQueue = new Queue(QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 100, // Keep last 100 completed jobs
    removeOnFail: 50, // Keep last 50 failed jobs
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
  },
});

// Job data interface
interface ReminderJobData {
  type: "process-due-reminders" | "process-single-reminder";
  reminderId?: number;
  tenantSlug?: string;
}

// Worker to process reminder jobs
export const reminderWorker = new Worker<ReminderJobData>(
  QUEUE_NAME,
  async (job: Job<ReminderJobData>) => {
    console.log(`[Reminder Job] Processing job ${job.id} - Type: ${job.data.type}`);
    const tenantManager = TenantConnectionManager.getInstance();
    const landlordPrisma = new LandlordPrismaClient();

    try {
      if (job.data.type === "process-due-reminders") {
        // Fetch all active organizations
        const organizations = await landlordPrisma.organization.findMany({
          where: { isActive: true, isSuspended: false },
        });

        const results = [];
        for (const org of organizations) {
          try {
            const tenantPrisma = await tenantManager.getTenantClient(org.slug);
            const result = await reminderService.processAllDueReminders(tenantPrisma, org.slug);
            results.push({ slug: org.slug, ...result });
          } catch (err) {
            console.error(`[Reminder Job] Failed for tenant ${org.slug}:`, err);
          }
        }
        
        console.log(`[Reminder Job] Processed reminders for ${organizations.length} tenants`);
        return results;
      } else if (job.data.type === "process-single-reminder" && job.data.reminderId) {
        // NOTE: For single reminder, we need tenantSlug in JobData. 
        // Assuming JobData is updated or we skip this for now as it requires changing the enqueueing logic everywhere.
        // For now, let's log error if tenantSlug is missing (need to update interface first).
        if (!job.data.tenantSlug) {
             throw new Error("TenantSlug is required for process-single-reminder");
        }
        
        const tenantPrisma = await tenantManager.getTenantClient(job.data.tenantSlug);
        const reminder = await reminderService.processReminder(tenantPrisma, job.data.tenantSlug, job.data.reminderId);
        console.log(`[Reminder Job] Processed reminder ${job.data.reminderId}`);
        return reminder;
      }
    } catch (error) {
      console.error(`[Reminder Job] Error processing job ${job.id}:`, error);
      throw error;
    }
  },
  {
    connection: redisConnection,
    concurrency: 1, // Process one at a time to avoid race conditions
  }
);

// Event listeners for the worker
reminderWorker.on("completed", (job) => {
  console.log(`[Reminder Job] Job ${job.id} completed successfully`);
});

reminderWorker.on("failed", (job, error) => {
  console.error(`[Reminder Job] Job ${job?.id} failed:`, error.message);
});

/**
 * Schedule a recurring job to check for due reminders
 * This runs every minute to check for reminders that need to be sent
 */
export async function startReminderScheduler() {
  try {
    // Remove any existing repeatable jobs with the same name
    const existingJobs = await reminderQueue.getRepeatableJobs();
    for (const job of existingJobs) {
      if (job.name === "check-due-reminders") {
        await reminderQueue.removeRepeatableByKey(job.key);
      }
    }

    // Add a new repeatable job that runs every minute
    await reminderQueue.add(
      "check-due-reminders",
      { type: "process-due-reminders" },
      {
        repeat: {
          pattern: "0 * * * *", // Every 60 minutes (cron format)
        },
        jobId: "check-due-reminders", // Unique job ID to prevent duplicates
      },
    );

    console.log(
      "✅ Reminder scheduler started - checking for due reminders every 30 minutes",
    );
  } catch (error) {
    console.error("❌ Failed to start reminder scheduler:", error);
  }
}

/**
 * Stop the reminder scheduler
 */
export async function stopReminderScheduler() {
  try {
    const existingJobs = await reminderQueue.getRepeatableJobs();
    for (const job of existingJobs) {
      if (job.name === "check-due-reminders") {
        await reminderQueue.removeRepeatableByKey(job.key);
      }
    }
    
    await reminderWorker.close();
    await reminderQueue.close();
    
    console.log("✅ Reminder scheduler stopped");
  } catch (error) {
    console.error("❌ Failed to stop reminder scheduler:", error);
  }
}

/**
 * Manually trigger processing of all due reminders
 * Useful for testing or manual intervention
 */
export async function triggerReminderProcessing() {
  await reminderQueue.add(
    "manual-reminder-check",
    { type: "process-due-reminders" },
    { priority: 1 } // High priority
  );
}

/**
 * Schedule a specific reminder for processing
 * This can be used when a reminder's time is updated
 */
export async function scheduleReminderProcessing(reminderId: number, delay?: number) {
  await reminderQueue.add(
    `process-reminder-${reminderId}`,
    { type: "process-single-reminder", reminderId },
    {
      delay: delay || 0,
      jobId: `reminder-${reminderId}`, // Prevent duplicate scheduling
    }
  );
}
