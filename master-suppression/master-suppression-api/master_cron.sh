#!/usr/bin/bash
#echo "$(date '+%Y-%m-%d %H:%M:%S') - Calling API" >> /home/master/public_html/master-suppression-api/master_cron_log.txt
curl -X GET http://master-suppression.lopsolutions.com:9002/api/master-export-file >> /home/master/public_html/master-suppression-api/master_cron_log.txt 2>&1