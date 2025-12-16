const axios = require('axios');
require('dotenv').config();

const logger = require('./../config/logger');

async function checkImportStatus(listId, importId) {
    try {
        const response = await run_get('GET', `${process.env.ONGAGE_URL}/${listId}/api/import/${importId}`, "");
        return response.data.payload.status_desc;
    } catch (error) {
        console.error('Error checking import status:', error);
        logger.error(`Error checking import status: ${JSON.stringify(error)}`);
        throw error;
    }
}

async function run(method, url, data) {
    try {
        return axios({
            method: method,
            url: url,
            data: data,
            headers: {
                'X_ACCOUNT_CODE': process.env.ONGAGE_ACCOUNT,
                'X_USERNAME' : process.env.ONGAGE_USERNAME,
                'X_PASSWORD' : process.env.ONGAGE_PASSWORD,
                'Content-Type': 'application/json'
            }
        });
    } catch (error) {
        console.error('Error checking import status:', error);
        throw error;
    }
}

async function run_get(sMethod, sUrl, responseType) {
    if (responseType) {
        try {
            const response = await axios({
                method: sMethod,
                url: sUrl,
                responseType: responseType,
                headers: {
                    'X_USERNAME': process.env.ONGAGE_USERNAME,
                    'X_PASSWORD': process.env.ONGAGE_PASSWORD,
                    'X_ACCOUNT_CODE': process.env.ONGAGE_ACCOUNT,
                    'Content-Type': 'application/json'
                }
            });
            return response;
        } catch (error) {
            logger.error('Error object:', error);
            throw error;
        }
    } else {
        try {
            const response = await axios({
                method: sMethod,
                url: sUrl,
                headers: {
                    'X_USERNAME': process.env.ONGAGE_USERNAME,
                    'X_PASSWORD': process.env.ONGAGE_PASSWORD,
                    'X_ACCOUNT_CODE': process.env.ONGAGE_ACCOUNT,
                    'Content-Type': 'application/json'
                }
            });
            return response;
        } catch (error) {
            logger.error('Error object:', error);
            throw error;
        }
    }
}

async function getListStatusFromAPI(listId) {

    try {
        const response = await run_get('GET', `${process.env.ONGAGE_URL}/api/lists/${listId}`, "");
        return {
            status:  response.data.metadata.error,
            data: response.data.payload,
        };
    } catch (error) {
        console.error('Error checking import status:', error.message);
        logger.error(`Error fetching list status from API: : ${JSON.stringify(error)}`);
        throw new Error('Error fetching list status from API: ' + error.message);
    }
}

module.exports = {
    checkImportStatus,
    getListStatusFromAPI,
    run,
    run_get
};
