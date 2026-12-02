window.angular.module('prismPluginsEniac.service.ModalIRSSalesCtrl',[])
.service('modalIRSSalesService', ['$uibModal','$q','ModelService','$http','$log','$sce','prismSessionInfo','ItemReturnIRSCtrlPrismService','$window',
// NB: For Angular-bootstrap 0.14.0 or later, use $uibModal above instead of $modal
function ($uibModal,$q,ModelService,$http,$log,$sce,prismSessionInfo,ItemReturnIRSCtrlPrismService,$window,$uibModalInstance) {

    var modalDefaults = {
        backdrop: true,
        keyboard: true,
        modalFade: true,
        templateUrl: '/customizations/template/Modal/IRSSalesModal.htm'
    };
	var d = new Date();
	var currentMonth=d.getMonth()+1;
	if (currentMonth.length=1)
		currentMonth = '0'+currentMonth;
    var modalOptions = {
        closeButtonText: 'Cancelar',
        actionButtonText: 'Continuar',
        headerText: 'Solicitud de Información',
        bodyText1: 'Perform this action?',
		DocType: [],
		Date: d.getFullYear() + '-' + currentMonth + '-' + d.getDate(),
		errorValidacion:'',
		ItemsIRS:'',
		DocSID:null

    };
	var Lst={};
	//$scope.LstPostFlag1 = [ {ID: '000001', Title: 'Chicago'}, {ID: '000002', Title: 'New York'}, {ID: '000003', Title: 'Washington'}, ]; 
	
	var fechaOrig=d.getFullYear() + '-' + d.getMonth() + '-' + d.getDay();
    this.showModal = function (customModalDefaults, customModalOptions) {
        if (!customModalDefaults) customModalDefaults = {};
        customModalDefaults.backdrop = 'static';
        return this.show(customModalDefaults, customModalOptions);
    };
    this.show = function (customModalDefaults, customModalOptions) {
        //Create temp objects to work with since we're in a singleton service
        var tempModalDefaults = {};
        var tempModalOptions = {};
		
		

        //Map angular-ui modal custom defaults to modal defaults defined in service
        angular.extend(tempModalDefaults, modalDefaults, customModalDefaults);

        //Map modal.html $scope custom properties to defaults defined in service
        angular.extend(tempModalOptions, modalOptions, customModalOptions);

        if (!tempModalDefaults.controller) {
            tempModalDefaults.controller = function ($scope, $uibModalInstance) {
                $scope.modalOptions = tempModalOptions;
				//AGREGA PRODUCTOS CON CANTIDAD A DEVOLVER MAYOR A 0
                $scope.modalOptions.ok = function () {
					//const contenedor = document.getElementById("textboxIRS-container");
					var deferred = $q.defer();
					
					$scope.modalOptions.errorValidacion="";
					var strErrorMessage="";
  					const arrCantidades = document.getElementsByClassName("cantidadItem");
					var strCantidadesADevolver="";
					var MotivoDevolucion =  document.getElementById("RazonDevolucion").options[document.getElementById("RazonDevolucion").selectedIndex].text;
					var TipoDocDesc = document.getElementById("TipoDocOrig").options[document.getElementById("TipoDocOrig").selectedIndex].text;
					var FolioFactOrg=document.getElementById("FolioFactOrg").value;
					
					var promiseArr=[];
					var TotalItemsaInsertar=0;
					var ContadorItemsInsertados=0;
					for (let index = 0; index < arrCantidades.length; index++) {
						var strCantidad = document.getElementById("cantidadItem_"+index).value;
						if (strCantidad!="")
							var Cantidad=parseInt(strCantidad);
						else
							var Cantidad=0;
						if (Cantidad>0)
							TotalItemsaInsertar++;
					}
					if (TotalItemsaInsertar>0)
						waitingDialog.show('Insertando Items');
						
					for (let index = 0; index < arrCantidades.length; index++) {
						var strCantidad = document.getElementById("cantidadItem_"+index).value;
						if (strCantidad!="")
							var Cantidad=parseInt(strCantidad);
						else
							var Cantidad=0;
						if (Cantidad>0)
						{
							//items.PRD_CODIGO_REAL + "|"+items.PTR_BRUTOPOS + "|"+JsonIRS.HED_LOCAL + "|"+JsonIRS.HED_USUARIO1+ "|"+TipoPagoVentaOriginal +"|"+strFechaFacturaComment1
							var InfoItem= document.getElementById("ItemDevolver_"+index);
							strCantidadesADevolver= InfoItem.value;
							var strALU= strCantidadesADevolver.split('|')[0];
							var strPrecio= strCantidadesADevolver.split('|')[1];
							var strCantidad= Cantidad;
							var strTiendaOrig= strCantidadesADevolver.split('|')[2];
							var strInfoOMS= strCantidadesADevolver.split('|')[3];
							var strTipoPagoOrig=strCantidadesADevolver.split('|')[4];
							var strFechaFactura =strCantidadesADevolver.split('|')[5];
							
							//Buscar SID Producto
							ItemReturnIRSCtrlPrismService.BuscarYCompletarDatoItem(strALU,prismSessionInfo.get().subsidiarysid,strCantidad,strPrecio,strTiendaOrig,strInfoOMS,strTipoPagoOrig,strFechaFactura).then(function(resultado){
								if (resultado.indexOf("|")!=-1)
								{
									//resultado=ItemSID + '|' + ItemDesc1 + '|' + strALU + '|' + strCantidad + '|' + strPrecio + '|' + strTiendaOrig + '|' + strInfoOMS+ '|' + strTipoPagoOrig + '|' + strFechaFactura
									//Insertar Item
									ModelService.get("Document",{sid:$scope.modalOptions.DocSID}).then(function(receipt){
										var newItem = ModelService.create('Item'); // create new instance of the model object
										//DocItem.document_sid=$scope.modalOptions.DocSID;
										newItem.invn_sbs_item_sid = resultado.split('|')[0]; // required field
										 // run insert function on created model object
										newItem.Description1=resultado.split('|')[1];
										newItem.quantity = resultado.split('|')[3];
										newItem.item_type = 2;
										//newItem.price = parseInt(strPrecio);
										
										//newItem.qty_available_for_return=1;
										newItem.Manual_Disc_Type=0;
										newItem.Manual_Disc_Value=parseInt(resultado.split('|')[4]);
										newItem.Manual_Disc_Reason='manual_discount';
										newItem.return_reason=MotivoDevolucion;
										receipt[0].addItem(newItem).then(function(){
											ContadorItemsInsertados++;
											if(TotalItemsaInsertar==ContadorItemsInsertados)
											{
												//ACTUALIZAR DOCUMENTO CON INFO  DE LA VENTA ORIGINAL
												//pagos.PAG_TIPOPAGO
												//HED_USUARIO1  Y HED_LOCAL
												var udf1_string='';
												var notes_return='';
												var comment1=''; //REF;39 BOLETA ELECT;2878853;1;012;11/07/2023
												if (strTiendaOrig=='121' && strInfoOMS!='')
													udf1_string= strInfoOMS.substring(3) + '|' + strInfoOMS.substring(0,3) 
												comment1='REF;' + TipoDocDesc + ';' + FolioFactOrg + ';' + '1;' + strTiendaOrig +';' + strFechaFactura + ';' + strTipoPagoOrig
												
												ModelService.get('Document', { sid: $scope.modalOptions.DocSID })
												.then(function(invoiceDoc)
												{
													var Doc = invoiceDoc[0];
													Doc.comment1 = comment1;
													Doc.udf_string1 = udf1_string;
													if (Doc.transaction_total_amt<0)
														Doc.pos_flag1="61 NOTA CRED ELECT";
													
													Doc.save().then(function(data)
													{
														setTimeout(function () { waitingDialog.hide(); }, 0);
														$window.location.reload();
														$uibModalInstance.close('Si');
													});
												}, function(error){$scope.modalOptions.errorValidacion='Hubo un error actualizando el documento:' + error.toString();
												});
												
												
												
											}
											
										});
									});
								}
								else
								{
									$scope.modalOptions.errorValidacion+=resultado;
								}
							});
							
						}
					}
					
					//return deferred.promise;
                };
				//BUSQUEDA DE DOCUMENTOS IRS
				$scope.modalOptions.buscar = function (FolioFactOrg,TipoDocOrig,fechaOrig) {
					//var d = $q.defer();

					$scope.modalOptions.errorValidacion="";
					$scope.modalOptions.ItemsIRS="";
					$scope.formattedMessage = $sce.trustAsHtml($scope.modalOptions.ItemsIRS);
					$scope.modalOptions = tempModalOptions;
					
					if ((FolioFactOrg!=undefined) && (TipoDocOrig!=undefined) && (fechaOrig!=undefined))
					{
						//$uibModalInstance.close('Si;' + FolioFactOrg + ';' +  TipoDocOrig + ';' + c);
						ModelService.get('Customization', {
							filter: 'name,eq,EniacProxy_SAMCL',
							cols: 'configuration'
						}).then(function(config) {
							if (config.length > 0)
							{
								var InfoConfig = config[0].configuration;
								var custom = angular.fromJson(InfoConfig);
								var strURLAPI_IRS = custom.URLAPI_IRS;
								var strAPIKEY_IRS = custom.APIKEY_IRS;

								var strFechaFactura = fechaOrig.getFullYear().toString() + "-" + (fechaOrig.getMonth()+1).toString().padStart(2, '0') +"-"+fechaOrig.getDate().toString().padStart(2, '0');
								var strFechaFacturaComment1 = fechaOrig.getDate().toString().padStart(2, '0') + "/" + (fechaOrig.getMonth()+1).toString().padStart(2, '0') +"/"+fechaOrig.getFullYear().toString();
					

									var reqBuscaDocIRS = {
										url: "/v1/rest/CALLSEARCHIRSSALES",
										method: "POST",
										dataType: "json",
										data: { "TipoDoc":TipoDocOrig, "Folio":FolioFactOrg, "Fecha":strFechaFactura, "auth-session":sessionStorage.getItem("PRISMAUTH"),
										"URLAPI_IRS":strURLAPI_IRS, "APIKEY_IRS":strAPIKEY_IRS },
										headers: { "accept":"text/json; charset=ISO-8859-1;", "auth-session":sessionStorage.getItem("PRISMAUTH")}
									};
									$http(reqBuscaDocIRS).then(function(responseIRS)
									{
										if (responseIRS.status == 200)
										{
											var dataResponseIRS = responseIRS.data;
											var respStatus = dataResponseIRS.split(String.fromCharCode(165))[0].split(':')[1];

											if (respStatus=="0")
											{
												var lstRazones=[];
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
													? (lstRazones = t)
													: (lstRazones = []);
													
													var strJsonIRS=dataResponseIRS.split(String.fromCharCode(165))[1];
													strJsonIRS = strJsonIRS.replace('json:','');
													var JsonIRS=angular.fromJson(strJsonIRS);
													//BUSCAR SI LA VENTA FUE PAGADA CON MERCADO PAGO, CODIGO 63 EN CAMPO -- pagos.PAG_TIPOPAGO
													var TipoPagoVentaOriginal='';
													JsonIRS.pagos.forEach(pagos => {
														if (pagos.PAG_TIPOPAGO=='63')
															TipoPagoVentaOriginal='MPOnline';
													});
												
													var i=0;
													var PrecioUnitario=0;
													var strTableIRS="<center><table><tr><td style='background-color:black;color:white' align='center'>Item</td><td style='background-color:black;color:white' align='center'>Cantidad</td><td style='background-color:black;color:white' align='center'>Precio</td><td style='background-color:black;color:white;width:100px;' align='center'>Devolver</td></tr>"
													JsonIRS.detalles.forEach(items => {
														PrecioUnitario = parseInt(items.PTR_BRUTOPOS) / parseInt(items.PTR_UNIDADES);
														strTableIRS+="<tr>";
														strTableIRS+="<td>" + items.PRD_CODIGO_REAL + "<input type='hidden' id='ItemDevolver_"+i+"' value='"+items.PRD_CODIGO_REAL + "|"+PrecioUnitario + "|"+JsonIRS.HED_LOCAL + "|"+JsonIRS.HED_USUARIO1+ "|"+TipoPagoVentaOriginal+"|"+strFechaFacturaComment1+"'</td>";
														strTableIRS+="<td align='center'>"+ items.PTR_UNIDADES+"</td>";
														strTableIRS+="<td>"+PrecioUnitario+ "</td>";
														strTableIRS+="<td align='center'><button id='menos' onclick='quitar("+i+");'>-</button>&nbsp;<input type='text' class='cantidadItem' id='cantidadItem_"+i+"' style='width : 30px; heigth : 1px' value='0' disabled>&nbsp;<button id='mas' onclick='agregar("+i+","+items.PTR_UNIDADES+");'>+</button></td>"
														strTableIRS+="</tr>";
														i++;
													});

													strTableIRS+="<tr><td colspan='4' style='background-color:black;color:white'>Razon de la Devolucion:&nbsp;";
													strTableIRS+="<select name='RazonDevolucion' id='RazonDevolucion' class='form-control'>";
													lstRazones.forEach(r =>{
														strTableIRS+="<option value='"+r.name+"'>"+r.name+"</option>";
													});			
													strTableIRS+="</select></td></tr>";
													strTableIRS+="</table></center>";

													
													strTableIRS+="</table></center>";

													$scope.modalOptions.ItemsIRS=strTableIRS;
													$scope.formattedMessage = $sce.trustAsHtml($scope.modalOptions.ItemsIRS);
													//$route.reload();
													//d.resolve();
													
												});
												
												
												
											}
											else
											{
												var msgStatus = dataResponseIRS.split(String.fromCharCode(165))[1].replace('codigo:','');
												$scope.modalOptions.errorValidacion="No pudo realizarse la busqueda, por el siguiente error:" + msgStatus;
												//d.reject();
											}
										}
										else
										{
											$scope.modalOptions.errorValidacion="No pudo realizarse la busqueda";
											//d.reject();
										}
									});
								

								
							}
							
						});

						
					}
					else
						 $scope.modalOptions.errorValidacion="Todos los datos son requeridos";

					//return d.promise;
                };
				
                $scope.modalOptions.close = function (result) {
                    //$uibModalInstance.dismiss('cancel');
					
						
                    $uibModalInstance.close(result);
					
                };
            };
        }
		
		

        return $uibModal.open(tempModalDefaults).result;
    };

   

	 this.loadPostFlag1=function(){
		var d = $q.defer();
		
		
			
			var listPosFlag = JSON.parse(sessionStorage.getItem('CHILE_POSFLAG_LIST'));
			console.log(listPosFlag.length);
			if((listPosFlag.length==0)){
				LayoutChilePpal.getPosFlagOptions().then(function(data){
					if(data.data.length>0){
						d.resolve(data.data);
					}else{
						d.reject();
					}
				}).catch(function(data){
					d.reject();
				});	
				

			}else{
				if(listPosFlag.length>0){
					d.resolve(listPosFlag);
				}else{
					d.reject();
				}
			}
		
		return d.promise;
		
	};

}]);
function agregar(pos,tope)
	{
		
		var cant = document.getElementById("cantidadItem_"+pos); 
		if (cant.value<tope)
			cant.value=parseInt(cant.value) + 1;
		
	}

	function quitar(pos)
	{
		var cant = document.getElementById("cantidadItem_"+pos); 
		if (cant.value>0)
			cant.value=parseInt(cant.value) - 1;
		
	}