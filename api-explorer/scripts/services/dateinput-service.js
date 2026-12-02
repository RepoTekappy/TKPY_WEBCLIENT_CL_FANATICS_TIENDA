/*
==============================================================================================================

Copyright © 2020 Retail Pro International, LLC. - All Rights Reserved.
This source code is Proprietary and Confidential Information of Retail Pro International, LLC.

==============================================================================================================
*/

window.angular.module('prismApp.common.services.DateInput', [])
    .factory('DateInput', [
        function () {
            'use strict';
            return{
                calendar_on:false,
                scope:''
            };
        }
    ]);
