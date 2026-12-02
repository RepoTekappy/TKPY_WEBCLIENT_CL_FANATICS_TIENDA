//***V.1.0***
prismApp.controller("ItemReturnIRSCtrl", ["$http", "$q", "$log","$scope", "modalIRSSalesService","Toast","$window","ModelService","prismSessionInfo","NotificationService", function ($http, $q, $log,$scope, modalIRSSalesService,Toast,$window,ModelService,prismSessionInfo,NotificationService) {
    $scope.listStores = [];
    $scope.listRazones=[];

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

    $scope.loadRazonesDev = function () {
      var d = $q.defer();
      
      var sub = prismSessionInfo.get().subsidiarysid;
     

      ModelService.get("Reason", {
        cols: "sid,name",
        filter:
          '(Name,NE,"Cust")AND(Name,NE,"Qty")AND(Name,NE,"Pkg")AND(Name,NE,"Lty")AND(subsidiary_sid,eq,' +
          sub +
          ")AND(active,eq,true)AND(reason_type,eq,8)",
        sort: "name,asc",
      }).then(function (t) {
        t && t.length > 1
        ? ($scope.listRazones = t)
        : ($scope.listRazones = []),
        d.resolve();
    });

  };

	$scope.CargarModalBusquedaIRS= function(){
    var d = $q.defer();

	var modalOptions = {
		closeButtonText: 'Cancelar',
		actionButtonText: 'Continuar',
		headerText: 'Devolución > Busqueda de Ventas IRS',
		bodyText1: 'Indique la siguiente información para buscar los items del documento: ' ,
    DocSID:$scope.document.sid
	};

	modalIRSSalesService.showModal({}, modalOptions)
		.then(function (resultContinuar) {
			if (resultContinuar=="Si") 
			{
				d.resolve();
			}
			else
			{
				d.reject();
			}

  		});
	}
}]);