var express = require('express');
const fs = require('fs');
const path = require('path');

require('dotenv').config();

var router = express.Router();

let cronJobs = [];

const findCronJobById = (id) => {
  return cronJobs.find(job => job.id === id);
};

// Endpoint to get all cron jobs
router.get('/cron', (req, res) => {
  res.status(200).json({success: 'Login Successfully.'});
});

// Endpoint to add a new cron job
router.post('/cron', (req, res) => {
  const { schedule, command } = req.body;

  // Validate schedule and command (add more validation as needed)
  if (!schedule || !command) {
    return res.status(400).json({ error: 'Schedule and command are required' });
  }

  // Create a new cron job
  const id = cronJobs.length + 1;
  const newCronJob = { id, schedule, command, isActive: true };

  // Set up a new cron job
  const task = cron.schedule(schedule, () => {
    console.log(`Running command: ${command}`);
    exec(command, (error, stdout, stderr) => {
      if (error) {
        console.error(`Error executing command: ${error.message}`);
        return;
      }
      if (stderr) {
        console.error(`Command stderr: ${stderr}`);
        return;
      }
      console.log(`Command stdout: ${stdout}`);
    });
  });

  newCronJob.task = task;
  cronJobs.push(newCronJob);

  res.status(201).json(newCronJob);
});

// Endpoint to update an existing cron job
router.put('/cron/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { schedule, command, isActive } = req.body;

  // Validate schedule and command (add more validation as needed)
  if (!schedule || !command) {
    return res.status(400).json({ error: 'Schedule and command are required' });
  }

  let updated = false;

  // Find the cron job and update it
  cronJobs = cronJobs.map(job => {
    if (job.id === id) {
      if (job.task) {
        job.task.destroy();
        job.task = null;
      }

      job.schedule = schedule;
      job.command = command;
      job.isActive = isActive;

      if (isActive) {
        job.task = cron.schedule(schedule, () => {
          console.log(`Running command: ${command}`);
          exec(command, (error, stdout, stderr) => {
            if (error) {
              console.error(`Error executing command: ${error.message}`);
              return;
            }
            if (stderr) {
              console.error(`Command stderr: ${stderr}`);
              return;
            }
            console.log(`Command stdout: ${stdout}`);
          });
        });
      }

      updated = true;
    }
    return job;
  });

  if (!updated) {
    return res.status(404).json({ error: 'Cron job not found' });
  }

  res.status(200).json({ message: 'Cron job updated successfully' });
});

// Endpoint to delete a cron job
router.delete('/cron/:id', (req, res) => {
  const id = parseInt(req.params.id);

  const index = cronJobs.findIndex(job => job.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Cron job not found' });
  }

  const jobToDelete = cronJobs[index];

  if (jobToDelete.task) {
    jobToDelete.task.destroy();
    jobToDelete.task = null;
  }

  cronJobs.splice(index, 1);

  res.status(200).json({ message: 'Cron job deleted successfully' });
});

// Endpoint to activate or deactivate a cron job
router.patch('/cron/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { isActive } = req.body;

  let updated = false;

  cronJobs = cronJobs.map(job => {
    if (job.id === id) {
      if (isActive !== job.isActive) {
        job.isActive = isActive;

        if (job.task) {
          job.task.destroy();
          job.task = null;
        }

        if (isActive) {
          job.task = cron.schedule(job.schedule, () => {
            console.log(`Running command: ${job.command}`);
            exec(job.command, (error, stdout, stderr) => {
              if (error) {
                console.error(`Error executing command: ${error.message}`);
                return;
              }
              if (stderr) {
                console.error(`Command stderr: ${stderr}`);
                return;
              }
              console.log(`Command stdout: ${stdout}`);
            });
          });
        }

        updated = true;
      }
    }
    return job;
  });

  if (!updated) {
    return res.status(404).json({ error: 'Cron job not found' });
  }

  res.status(200).json({ message: 'Cron job updated successfully' });
});


module.exports = router;
