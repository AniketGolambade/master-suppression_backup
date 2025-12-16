const fs = require('fs');
const path = require('path');

// Function to create a folder if it doesn't exist
async function createFolder(folderPath, mode) {
    return new Promise((resolve, reject) => {
        fs.mkdir(folderPath, { recursive: true, mode }, (err) => {
            if (err) {
                reject(err);
            } else {
                resolve();
            }
        });
    });
}

// Function to remove a folder and all its contents
async function removeFolder(folderPath) {
    return new Promise((resolve, reject) => {
        fs.rmdir(folderPath, { recursive: true }, (err) => {
            if (err) {
                reject(err);
            } else {
                resolve();
            }
        });
    });
}

// Function to delay execution
async function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = {
    createFolder,
    removeFolder,
    delay
};
