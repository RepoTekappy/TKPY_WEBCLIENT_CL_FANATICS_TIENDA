/*
==============================================================================================================

Copyright © 2020 Retail Pro International, LLC. - All Rights Reserved.
This source code is Proprietary and Confidential Information of Retail Pro International, LLC.

==============================================================================================================
*/

window.angular.module('prismApp.common.services.loginMonitor', [])
	.factory('LoginMonitor', [
		function () {
			'use strict';

			var loginMessage = '';

			function clearMessage(){
				loginMessage = '';
			}

			function writeMessage(message, clearFirst){
				if(clearFirst){
					clearMessage();
				}
				loginMessage += message;
			}

			return {
				writeMessage: writeMessage,
				clearData: clearMessage,
				loginData: loginMessage
			};
		}]);
