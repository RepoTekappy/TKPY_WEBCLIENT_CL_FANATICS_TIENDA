/*
==============================================================================================================

Copyright © 2020 Retail Pro International, LLC. - All Rights Reserved.
This source code is Proprietary and Confidential Information of Retail Pro International, LLC.

==============================================================================================================
*/

window.angular.module('prismPluginsSample.controller.cayanCancelController', [])
  .controller('cayanCancelController', ['$scope', '$uibModalInstance',
    function ($scope, $uibModalInstance) {
      'use strict';

      $scope.closeForm = function (closeAction) { // define function to close modal
        $uibModalInstance.close(closeAction); // close the modal, pass the closeAction variable
      };
    }
  ]);
