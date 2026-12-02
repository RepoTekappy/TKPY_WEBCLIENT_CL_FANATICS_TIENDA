//***V.1.0***
prismApp.controller("ItemReturnCtrl", ["$http", "$q", "$log","$scope", "modalDepositService","Toast","DepositService","$window","ModelService","prismSessionInfo","NotificationService", function ($http, $q, $log,$scope, modalDepositService,Toast,DepositService,$window,ModelService,prismSessionInfo,NotificationService) {
    $scope.listStores = [];

    $scope.loadStores = function () {
        var d = $q.defer();
        
        var t = prismSessionInfo.get().subsidiarysid;
        var filtroStore = "(active,eq,true)AND(subsidiary_sid,eq," + t + ")";

        ModelService.get("Store", {
            cols: "sid,store_name,store_number,store_code,active,subsidiary_sid",
            filter: filtroStore,
          })
          .then(
            function (e) {
              e && e.length > 1
                ? ($scope.listStores = e)
                : ($scope.listStores = []),
                d.resolve();
            },
            function () {
              ($scope.listStores = []), d.reject();
            }
          )
 
    };
	$scope.ValidarDevolucion= function(){
    var d = $q.defer();
    var TiendaDevolucion = prismSessionInfo.get().storesid;
	if ($scope.$parent.$parent.selectedDocument!=undefined)
	{
		if ($scope.$parent.$parent.totalReturnQuantity>0){
			var ItemReturnSID= $scope.$parent.$parent.selectedDocument.sid;

			var filtroStore = "(sid,eq," + TiendaDevolucion + ")";
			
			var headers;
			var incluirColCentral;
			//if ($scope.prefs.centrals_returns_enabled) {
				headers = {'Centrals-Mode': 'Primary'};
				incluirColCentral=',from_centrals';
			//}

			ModelService.get("Store", {
			  cols: "*",
			  filter: filtroStore,
			})
			.then(
			  function (s) {
				  var TipoTiendaDev= s[0].address6; //MONOMARCA / MULTIMARCA
				  //var MarcaTiendaDev=s[0].store_name.split(' ')[0];
				  var MarcaTiendaDev=s[0].address1;
				  ModelService.get("Document", {
					  cols: "sid,original_store_uid,storesid"+ incluirColCentral,
					  filter: "(sid,eq,"+ ItemReturnSID + ")",
					}, headers)
					.then(
					  function (doc) {
						  var TiendaVenta=doc[0].original_store_uid;
						  ModelService.get("Store", {
							  cols: "*",
							  filter: "(sid,eq," + TiendaVenta + ")",
							})
							.then(
							  function (sv) {
								  //var MarcaTiendaVenta=sv[0].store_name.split(' ')[0];
								  var MarcaTiendaVenta=sv[0].address1;
								  
								  if (TipoTiendaDev.toUpperCase()=="MONOMARCA")
								  {
									  if (MarcaTiendaDev.toUpperCase()==MarcaTiendaVenta.toUpperCase())
									  {
										  $scope.returnToDocument();
										  d.resolve();
									  }
									  else
									  {
										  NotificationService.addAlert('No puede generarse una devolución de una tienda que no pertezca a la misma marca de esta tienda: ' + MarcaTiendaDev, 'Validación').then(function () {
											// exit the plugin and cancel tender process
											d.reject();
										});
									  }
								  }
								  else
								  {
									  $scope.returnToDocument();
									  d.resolve();
								  }
								  
							  });
						  
					  });
						  
				  
				 

				  d.resolve();
			  },
			  function () {
				 d.reject();
			  }
			)
		}
		else
		{
			$scope.returnToDocument();
			d.resolve();
		}

	}
	else
	{
		$scope.returnToDocument();
		d.resolve();
	}
	
	
  };
}]);