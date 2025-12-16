const fs = require('fs');
const axios = require('axios');
const path = require('path');
const AdmZip = require('adm-zip');
const { format } = require('date-fns');
const logger = require('../config/logger');
const { run, run_get } = require('../services/ongageService');
const { addMasterSuppressionExportLog } = require('../services/masterSuppressionLogService');
const { delay } = require('../helpers/helpers');

require('dotenv').config();

async function processExportForRemove(RemoveUploadFolderPath, Export_Id, clientId, listId, name, date_format, file_format, fields_selected, segmentIdss) {
    const exportData = {
        name,
        date_format,
        file_format,
        fields_selected
    };
    var start_date=new Date();

    const createExportResponse = await run('POST', `${process.env.ONGAGE_URL}/${Export_Id}/api/export`, exportData);
    const exportId = createExportResponse.data.payload.id;
    var Ongage_response_log=createExportResponse.data.payload;

    let exportCompleted = false;
    const startDate = new Date();
    let statusData1;
    while (!exportCompleted) {
        const getStatusResponse = await run_get('GET', `${process.env.ONGAGE_URL}/${Export_Id}/api/export/${exportId}`, "");
        statusData1 = {
            status: getStatusResponse.status,
            status_file: getStatusResponse.data.payload.status_desc
        };
        logger.info(`${listId}=${statusData1.status_file}`);
        if (statusData1.status_file === 'Completed') {
            exportCompleted = true;
            logger.info(`Remove export process completed Successfully => ${Export_Id} `);
        }else if (statusData1.status_file === 'Invalid') {
            exportCompleted = true;
            logger.info(`Remove export process Invalid => ${Export_Id} `);
        } else {
            await delay(30000);
        }
    }
    
    var ended_date=new Date();

    const retrieveResponse = await run_get('GET', `${process.env.ONGAGE_URL}/api/export/${exportId}/retrieve`, 'arraybuffer');
    const zip = new AdmZip(retrieveResponse.data);
    const zipEntries = zip.getEntries();
    const firstEntry = zipEntries[0];
    const fileBuffer = firstEntry.getData();
    const csvContent = fileBuffer.toString();
    const csvString = csvContent.split('\n').map(row => row.split(',')).map(row => row[0]).join('\r\n');
    
    var fileName_log=`${name}_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`;

    const csvFilePath = path.join(RemoveUploadFolderPath, `${name}_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`);

    fs.writeFileSync(csvFilePath, csvString, { encoding: 'utf8' });
    
    await addMasterSuppressionExportLog(start_date, ended_date, clientId, listId, segmentIdss, Export_Id, "Generate Suppression Remove Export CSV file", exportData, Ongage_response_log, statusData1.status_file, fileName_log)
    .then(result => {
        logger.info(`Generate Suppression remove export File Log: ${result}`);
    })
    .catch(error => {
        logger.error(`Generate Suppression remove export File Error log: ${error}`);
        
    });

    return csvFilePath;
}

async function processExport(subUploadFolderPath, masterSuppressionList, clientId, listId, segmentIdss, name, date_format, file_format, fields_selected) {
    try {
        const exportData = {
            name,
            date_format,
            file_format,
            segment_id: segmentIdss,
            fields_selected
        };

        logger.info(`Export Data: ${JSON.stringify(exportData)}`);
        const start_date = new Date();

        const createExportResponse = await run('POST', `${process.env.ONGAGE_URL}/${listId}/api/export`, exportData);
        const exportId = createExportResponse.data.payload.id;
        const Ongage_response_log = createExportResponse.data.payload;

        let exportCompleted = false;
        let statusData1;
        while (!exportCompleted) {
            const getStatusResponse = await run_get('GET', `${process.env.ONGAGE_URL}/${listId}/api/export/${exportId}`, "");
            statusData1 = {
                status: getStatusResponse.status,
                status_file: getStatusResponse.data.payload.status_desc
            };
            if (statusData1.status_file === 'Completed') {
                exportCompleted = true;
                logger.info(`Export Status successfully for List ID : ${listId} : Export ID : ${exportId} : Status : ${statusData1.status_file}`);
            }else if (statusData1.status_file === 'Invalid') {
                exportCompleted = true;
                logger.info(`Export Status Invalid for List ID : ${listId} : Export ID : ${exportId} : Status : ${statusData1.status_file}`);
            }  else {
                await delay(30000);
            }
        }

        const ended_date = new Date();

        const retrieveResponse = await run_get('GET', `${process.env.ONGAGE_URL}/api/export/${exportId}/retrieve`, 'arraybuffer');
        const zip = new AdmZip(retrieveResponse.data);
        const zipEntries = zip.getEntries();
        const firstEntry = zipEntries[0];
        const fileBuffer = firstEntry.getData();
        const csvContent = fileBuffer.toString();
        const csvString = csvContent.split('\n').map(row => row.split(',')).map(row => row[0]).join('\r\n');

        const fileName_log = `${name}_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`;
        const csvFilePath = path.join(subUploadFolderPath, fileName_log);

        fs.writeFileSync(csvFilePath, csvString, {
            encoding: 'utf8'
        });

        await addMasterSuppressionExportLog(start_date, ended_date, clientId, listId, segmentIdss, masterSuppressionList, "Create Export CSV File", exportData, Ongage_response_log, statusData1.status_file, fileName_log)
        .then(result => {
            logger.info(`Create CSV export File: ${result} => ${csvFilePath}`);
        })
        .catch(error => {
            logger.error(`Create CSV export File Error: ${error} => ${csvFilePath}`);
        });

        return csvFilePath;
    } catch (error) {
        logger.error('Error in processExport:', error);
        throw error;
    }
}

module.exports = {
    processExportForRemove,
    processExport
};
