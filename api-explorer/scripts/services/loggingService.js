/*
==============================================================================================================

Copyright © 2020 Retail Pro International, LLC. - All Rights Reserved.
This source code is Proprietary and Confidential Information of Retail Pro International, LLC.

==============================================================================================================
*/

window.angular.module('prismApp.common.services.LoggingService', [])
	.factory('LoggingService', [
		function () {
			'use strict';

			var logLines = [];

			function clearLog(){
				return [];
			}

			return {
				CleanLog:clearLog,
				LogData: logLines
			};
		}]);
