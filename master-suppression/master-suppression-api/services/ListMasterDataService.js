const ListDataMasters = require('../models/ListDataMasters');
const { getListStatusFromAPI } = require('./ongageService');
const logger = require('./../config/logger');

const getSegmentDataMasterFromDatabaseForApi = async (listId = '') => {
    try {
        let data;
        if (listId) {
            data = await ListDataMasters.findOne({
                where: {
                    listId: listId,
                    status: true,
                    deleted: false
                }
            });
        } else {
            data = await ListDataMasters.findAll({
                where: {
                    status: true,
                    deleted: false
                }
            });
        }

        // Check if data is not an array and wrap it into an array
        if (!Array.isArray(data)) {
            data = data ? [data] : [];
        }

        return data.map(item => {
            const parsedData = item.toJSON();
            if (parsedData.segmentIds) {
                if (typeof parsedData.segmentIds === 'string') {
                    let segmentIdsStr = parsedData.segmentIds.replace(/[\[\]]/g, '');
                    parsedData.segmentIds = segmentIdsStr.split(',').map(id => parseInt(id.trim(), 10));
                } else if (!Array.isArray(parsedData.segmentIds)) {
                    parsedData.segmentIds = [parseInt(parsedData.segmentIds, 10)];
                }
            } else {
                parsedData.segmentIds = [];
            }
            return parsedData;
        });
    } catch (error) {
        logger.error(`Error fetching List by parameter data from database ${error.message}`);
        throw new Error('Error fetching List by parameter data from database: ' + error.message);
    }
};

const getListMasterDataFromDatabase = async () => {
    try {
        const data = await ListDataMasters.findAll({
            where: {
                deleted: false
            }
        });
    
        return data.map(item => {
            const parsedData = item.toJSON();
            if (parsedData.segmentIds) {
                if (typeof parsedData.segmentIds === 'string') {
                let segmentIdsStr = parsedData.segmentIds.replace(/[\[\]]/g, '');
                parsedData.segmentIds = segmentIdsStr.split(',').map(id => parseInt(id.trim(), 10));
                } else if (!Array.isArray(parsedData.segmentIds)) {
                parsedData.segmentIds = [parseInt(parsedData.segmentIds, 10)];
                }
            } else {
                parsedData.segmentIds = [];
            }
            return parsedData;
        });
    } catch (error) {
        logger.error(`Error fetching lists data from database ${error.message}`);
        throw new Error('Error fetching lists data from database: ' + error.message);
    }
};

const addSegmentDataMasterToDatabase = async (clientId, listId, segmentIds, masterSuppressionList) => {
    try {

        const existingRecord = await ListDataMasters.findOne({
            where: {
                clientId: clientId,
                listId: listId
            }
        });

        if (!existingRecord) {

            const result = await ListDataMasters.create({
                clientId,
                listId,
                segmentIds: Array.isArray(segmentIds) ? segmentIds.join(',') : segmentIds,
                masterSuppressionList
            });
            console.log(`Data inserted successfully for clientId: ${clientId} and listId: ${listId}`);
            logger.info(`Data inserted successfully for clientId: ${clientId} and listId: ${listId}`);
            return { message: 'Data inserted successfully', record: result };
        }else{
            logger.info(`Record already exists for clientId: ${clientId} and listId: ${listId}`);
            console.log(`Record already exists for clientId: ${clientId} and listId: ${listId}`);
            return { message: 'Record already exists', record: existingRecord };
        }
    } catch (error) {
        logger.error(`Error adding data to master table: ${error}`);
        console.error('Error adding data to master table:', error);
        throw new Error('Failed to insert data into master table');
    }
};

async function updateDataMastersTable(clientId, listId, segmentIds, masterSuppressionList, id) {
    try {
        const data = await ListDataMasters.findByPk(id);
        if (!data) {
            logger.error(`Record not found ${id}`);
            throw new Error('Record not found');
        }

        data.clientId = clientId;
        data.listId = listId;
        data.segmentIds = Array.isArray(segmentIds) ? segmentIds.join(',') : segmentIds;
        data.masterSuppressionList = masterSuppressionList;

        await data.save();
        return data;
    } catch (error) {
        logger.error(`Error updating data in database ${error.message}`);
        throw new Error('Error updating data in database: ' + error.message);
    }
}

async function deleteDataFromMastersTable(id) {
    try {
        const data = await ListDataMasters.findByPk(id);
        if (!data) {
            logger.error(`Record not found ${id}`);
            throw new Error('Record not found');
        } 
        data.deleted = true;
        await data.save();
        return data;
    } catch (error) {
        logger.error(`Error deleting data in database ${error.message}`);
        throw new Error('Error deleting data in database: ' + error.message);
    }
}

async function statusChangeDataFromMastersTable(id, newStatus) {
    try {
        const record = await ListDataMasters.findByPk(id);
        if (!record) {
            logger.error(`Record not found ${id}`);
            throw new Error('Record not found');
        }

        const oppositeStatus = newStatus === 1 ? 0 : 1;

        record.status = newStatus;
        await record.save();

        return record;
    } catch (error) {
        logger.error(`Error changing data status in database ${id}: ${error.message}`);
        throw new Error('Error changing data status in database: ' + error.message);
    }
}

async function statusChangeDataFromMastersTableByListId(listId) {
    try {
        const currentDateTime = new Date();

        const record = await ListDataMasters.findOne({
            where: {
                listId: listId
            }
        });

        if (!record) {
            logger.info(`Record not found for list ID: ${listId}`);
            console.log(`Record not found for list ID: ${listId}`);
            return false;
        }

        const listIdDB = record.listId;
        const listStatus = await getListStatusFromAPI(listIdDB);
        if (listStatus.status === false) {
            record.status = 1;
            record.endDate = currentDateTime;
            await record.save();
        }else{
            record.status = 0;
            record.endDate = currentDateTime;
            await record.save();
            return false;
        }

        return true;
            
    } catch (error) {
        logger.error(`Error changing data status in database for list ID ${listId}: ${error.message}`);
        throw new Error(`Error changing data status in database for list ID ${listId}: ${error.message}`);
    }
}

module.exports = {
    getListMasterDataFromDatabase,
    getSegmentDataMasterFromDatabaseForApi,
    addSegmentDataMasterToDatabase,
    updateDataMastersTable,
    deleteDataFromMastersTable,
    statusChangeDataFromMastersTable,
    statusChangeDataFromMastersTableByListId
};
