const express = require('express');
const router = express.Router();
const path = require('path');
const { format } = require('date-fns');
const axios = require('axios');
const { createFolder, delay } = require('../helpers/helpers');
const { checkImportStatus, run, run_get } = require('../services/ongageService');
const { addMasterSuppressionExportLog, getMasterSuppressionLogs } = require('../services/masterSuppressionLogService');
const { processExport, processExportForRemove } = require('../services/exportService');
const { getListMasterDataFromDatabase, getSegmentDataMasterFromDatabaseForApi, addSegmentDataMasterToDatabase, updateDataMastersTable, deleteDataFromMastersTable, statusChangeDataFromMastersTable, statusChangeDataFromMastersTableByListId } = require('../services/ListMasterDataService');
const logger = require('../config/logger');

const authenticateJWT = require('../middleware/auth');

require('dotenv').config();

router.get('/', (req, res) => {
    console.log('Index route hit');
    res.send('Index route working');
});

router.post('/get-lists', async (req, res) => {
    const { type, name_like } = req.body;
    try {

        let url = `${process.env.ONGAGE_URL}/api/lists?type=${type}`;

        if (name_like) {
            url += `&name_like=${name_like}`;
        }

        const getResponse = await run_get('GET', url, "");
        const data = {
            metadata: getResponse.data.metadata,
            payload: getResponse.data.payload
        };
        res.status(200).json(data);
    } catch (error) {
        logger.error('Error in /getLists route:', error);
        res.status(500).json({ error: 'Getting lists Error' });
    }
});

router.post('/get-segments', async (req, res) => {
    const { list_id } = req.body;
    try {
        const getResponse = await run_get('GET', `${process.env.ONGAGE_URL}/${list_id}/api/segments?limit=500`, "");
        const data = {
            metadata: getResponse.data.metadata,
            payload: getResponse.data.payload
        };
        res.status(200).json(data);
    } catch (error) {
        logger.error('Error in /getLists route:', error);
        res.status(500).json({ error: 'Getting lists Error' });
    }
});

router.post('/add-master-lists', async (req, res) => {
    const { clientId, listId, segmentIds, masterSuppressionList } = req.body;

    try {
        const results = await addSegmentDataMasterToDatabase(clientId, listId, segmentIds, masterSuppressionList);
        res.status(200).json({ success: true, message: results.message });
    } catch (error) {
        console.error('Error inserting data:', error);
        res.status(500).json({ success: false, error: 'Failed to insert data' });
    }
});

router.get('/get-master-data-list', async (req, res) => {
    try {
        const results = await getListMasterDataFromDatabase();
        res.status(200).json({ success: true, payload: results });
    } catch (error) {
        console.error('Error fetching segment data:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch segment data' });
    }
});

router.put('/update-master-list-data/:id', async (req, res) => {
    const id = req.params.id;
    const { clientId, listId, segmentIds, masterSuppressionList } = req.body;

    if (!id) {
        return res.status(400).json({ success: false, error: 'Missing required field: id' });
    }

    if (!clientId && !listId && !segmentIds && !masterSuppressionList) {
        return res.status(400).json({ success: false, error: 'No any record update' });
    }

    try {
        const updatedData = await updateDataMastersTable(clientId, listId, segmentIds, masterSuppressionList, id);
        res.status(200).json({ success: true, message: 'Data updated successfully', payload: updatedData });
    } catch (error) {
        console.error('Error updating segment data:', error);
        res.status(500).json({ success: false, error: 'No any record updated' });
    }
});

router.put('/change-master-list-status/:id', async (req, res) => {
    const id = req.params.id;
    const newStatus = req.body.newStatus;

    if (!id) {
        return res.status(400).json({ success: false, error: 'Missing required field: id' });
    }

    try {
        await statusChangeDataFromMastersTable(id, newStatus);
        res.status(200).json({ success: true, message: 'Data status changed successfully' });
    } catch (error) {
        console.error('Error changing segment data status:', error);
        if (error.message === 'Record not found') {
            res.status(404).json({ success: false, error: error.message });
        } else {
            res.status(500).json({ success: false, error: 'Failed to change segment data status' });
        }
    }
});

router.delete('/delete-masters-list-data/:id', async (req, res) => {
    const id = req.params.id;

    if (!id) {
        return res.status(400).json({ success: false, error: 'Missing required field: id' });
    }

    try {
        await deleteDataFromMastersTable(id);
        res.status(200).json({ success: true, message: 'Data deleted successfully' });
    } catch (error) {
        console.error('Error deleting data:', error);
        res.status(500).json({ success: false, error: 'Failed to delete data' });
    }
});

router.post('/get-master-suppression-logs', async (req, res) => {
    const { client_id, start_date, end_date } = req.body;
  
    try {
      const logs = await getMasterSuppressionLogs(client_id, start_date, end_date);
      res.status(200).json({ success: true, logs });
    } catch (error) {
      console.error('Error fetching logs:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch logs' });
    }
});

router.get('/master-export-file/:listId?', async (req, res) => {
    try {

        //const listIdParam = req.params.listId;
        let { listId } = req.params;
        let dataFormaster;

        if (!listId) {
            dataFormaster = await getSegmentDataMasterFromDatabaseForApi();
        }else{
            dataFormaster = await getSegmentDataMasterFromDatabaseForApi(listId);
        }
        
        for (const { clientId, listId, segmentIds, masterSuppressionList } of dataFormaster) {
            
            logger.info(`Client ID => ${clientId}, List ID: ${listId}, Segment ID: ${segmentIds}, Master Suppression : ${masterSuppressionList}`);

            const listStatus = await statusChangeDataFromMastersTableByListId(listId);

            if(listStatus) {
                const todayDate = new Date().toISOString().slice(0, 10);
                const baseUploadFolderPath = path.join(__dirname, '../upload');
                const baseUploadMeganFolderPath = path.join(__dirname, '../upload', 'Master');
                const mainUploadFolderPath = path.join(baseUploadMeganFolderPath, clientId);
                const DateUploadFolderPath = path.join(mainUploadFolderPath, todayDate);
                const subUploadFolderPath = path.join(DateUploadFolderPath, 'Add');
                const RemoveUploadFolderPath = path.join(DateUploadFolderPath, 'Remove');

                await createFolder(baseUploadFolderPath, '0777');
                await createFolder(baseUploadMeganFolderPath, '0777');
                await createFolder(mainUploadFolderPath, '0777');
                await createFolder(RemoveUploadFolderPath, '0777');
                await createFolder(subUploadFolderPath, '0777');

                const today = new Date().getDay();
                const date_format = "mm/dd/yyyy";
                const file_format = "csv";
                const fields_selected = ["email"];
                
                const removeProcessDays = process.env.REMOVE_PROCESS_DAYS.split(',').map(day => parseInt(day, 10));

                if (removeProcessDays.includes(today)) {

                    const currentDate_name = format(new Date(), 'yyyyMMdd_HHmmss');
                    const name = `master_Suppression_${listId}_${currentDate_name}`;

                    const filePath = await processExportForRemove(RemoveUploadFolderPath, masterSuppressionList, clientId, listId, name, date_format, file_format, fields_selected, segmentIds);
                    
                    const filename = path.basename(filePath);
                    const baseURL = `${process.env.LIVE_MASTER_UPLOAD_URL}/${clientId}/`;
                    const currentDateForPath = format(new Date(), 'yyyy-MM-dd');
                    const fileLivePath = `${baseURL}${currentDateForPath}/Remove/${filename}`;

                    const dataForRemove = {
                        list_id: masterSuppressionList,
                        file_url: fileLivePath,
                        csv_delimiter: ",",
                        import_type: "suppression",
                        import_action: "remove"
                    };

                    const start_date = new Date();
                    const remove = await run('POST', `${process.env.ONGAGE_URL}/${listId}/api/import`, dataForRemove);

                    const importId = remove.data.payload.id;
                    let finalStatus = await checkImportStatus(listId, importId);

                    let ended_date = new Date();
                    let exportCompleted = false;

                    let msgForDatabaseStatus = `Checking Remove Status for List ID : ${listId} : Remove Import ID : ${importId} : Status : ${finalStatus}`

                    while (!exportCompleted) {
                        finalStatus = await checkImportStatus(listId, importId);
                        logger.info(`Checking Remove Status for List ID : ${listId} : Remove Import ID : ${importId} : Status : ${finalStatus}`);
                        ended_date = new Date();
                        if (finalStatus === 'Completed') {
                            exportCompleted = true;
                            msgForDatabaseStatus = `Remove Import process completed successfully. List ID = ${listId} => Remove Import ID : ${importId}`
                            logger.info('Remove Import process completed successfully.');
                        }else if (finalStatus === 'Invalid') {
                            exportCompleted = true;
                            msgForDatabaseStatus = `Remove Import process failed due to invalid status. List ID = ${listId} => Remove Import ID : ${importId}`;
                        } else {
                            await delay(30000);
                        }
                    }

                    await addMasterSuppressionExportLog(start_date, ended_date, clientId, listId, segmentIds, masterSuppressionList, msgForDatabaseStatus, dataForRemove, remove.data.payload, finalStatus, "Pending")
                    .then(result => {
                        logger.info(`Remove Suppression export file : List ID : ${listId} : Master Suppression List : ${masterSuppressionList} : Remove Import ID : ${importId} : ${result}`);
                    })
                    .catch(error => {
                        logger.error(`Remove failed Suppression export file : List ID : ${listId} : Master Suppression List : ${masterSuppressionList} : Remove Import ID : ${importId} : ${error}`);
                    });
                }

                const currentDate_name = format(new Date(), 'yyyyMMdd_HHmmss');
                const name = `master_Export_${listId}_${currentDate_name}`;

                if (!name || !date_format || !file_format || !segmentIds) {
                    return res.status(412).json({
                        error: 'Invalid Data',
                        message: 'Missing required parameters'
                    });
                }

                const filePath = await processExport(subUploadFolderPath, masterSuppressionList, clientId, listId, segmentIds, name, date_format, file_format, fields_selected);

                const filename = path.basename(filePath);
                const baseURL = `${process.env.LIVE_MASTER_UPLOAD_URL}/${clientId}/`;
                const currentDateForPath = format(new Date(), 'yyyy-MM-dd');
                const fileLivePath = `${baseURL}${currentDateForPath}/Add/${filename}`;

                const dataForAdd = {
                    list_id: masterSuppressionList,
                    file_url: fileLivePath,
                    csv_delimiter: ",",
                    import_type: "suppression",
                    import_action: "add"
                };

                const addDataintoSuppression = await run('POST', `${process.env.ONGAGE_URL}/${listId}/api/import`, dataForAdd);
                const importId = addDataintoSuppression.data.payload.id;
                let finalStatus = await checkImportStatus(listId, importId);

                let msgForDatabaseStatus = `Pending Exported CSV file Importing into suppression list ${addDataintoSuppression}`;

                let ended_date = new Date();
                let exportCompleted = false;

                while (!exportCompleted) {
                    finalStatus = await checkImportStatus(listId, importId);
                    logger.info(`Checking Add Status for Suppression List ID : ${listId} : Add Import ID : ${importId} : Status : ${finalStatus}`);
                    ended_date = new Date();
                    if (finalStatus === 'Completed') {
                        exportCompleted = true;
                        msgForDatabaseStatus = `Success Exported CSV file Imported into suppression list ${masterSuppressionList} Add Import ID : ${importId} completed successfully.`;
                    }else if (finalStatus === 'Invalid') {
                        exportCompleted = true;
                        msgForDatabaseStatus = `Failed Exported CSV file Importing into suppression list ${masterSuppressionList} Add Import ID : ${importId}`;
                    } else {
                        await delay(30000);
                    }
                }

                const currentDateTime = new Date();

                await addMasterSuppressionExportLog(currentDateTime, ended_date, clientId, listId, segmentIds, masterSuppressionList, msgForDatabaseStatus, dataForAdd, addDataintoSuppression.data.payload, finalStatus, "Pending")
                .then(result => {
                    logger.info(`Add Import Log added: ${JSON.stringify(result)}`);
                })
                .catch(error => {
                    logger.error(`Add Import Error adding log: ${error}`);
                });
            }else{
                logger.error(`List ID Inactive: ${listId}`);
            }
        }

        res.status(200).json({
            success: true,
            message: 'Export completed successfully'
        });
    } catch (error) {
        logger.error('Process Error:', error);
        res.status(500).json({
            error: 'Internal Server Error',
            message: error.message
        });
    }
});

module.exports = router;
