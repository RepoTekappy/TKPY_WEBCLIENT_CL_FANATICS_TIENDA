//***V.1.0***
var DepositService = ['$q', '$http', 
function ($q, $http) {

return {
	
	//***********************************************
	//BUSCA LA CANTIDAD DE ITEMS EN EL DOC Y VALIDA SI ALCANZO EL MAXIMO
	//***********************************************
	GetDeposit: function(SID){
		var d 	= $q.defer();
		
		var reqDeposit = {
            url: "/v1/rest/CALLGETDEPOSIT",
            method: "GET",
            dataType: "json",
            data: {"ZOUTCONTROL_SID":SID },
            headers: { "accept":"text/json; charset=ISO-8859-1;", "auth-session":sessionStorage.getItem("PRISMAUTH")}
            };
            $http(reqDeposit).then(function(responseDeposit){
                if (responseDeposit.status == 200){
                    var dataResponseDeposit = responseDeposit.data;
                    var respStatus = dataResponseDeposit.split(String.fromCharCode(165))[0].split(':')[1];
                    if (respStatus == "0")
                    {
                        var respDeposito = dataResponseDeposit.split(String.fromCharCode(165))[2].split(':')[1];
                        d.resolve(respDeposito);
                        //return respDeposito;
                    }
                    else
                    {
                        deferred.resolve("");
                        //return "";
                    }
                }
                else
                {
                    deferred.resolve("");
                    //return;
                }
                

            });
		
		
		
		return d.promise;
	}
	
};

}];


var app = window.angular.module('prismPluginsEniac.service.DepositService', [])
.service('DepositService', DepositService);
