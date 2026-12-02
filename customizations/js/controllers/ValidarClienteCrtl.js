/*
This directive allows us to pass a function in on an enter key to do what we want.
 */
angular.module("prismApp").directive('dlEnterKey', function () {
    return function (scope, element, attrs) {

        element.bind("keydown keypress", function (event) {
            var keyCode = event.which || event.keyCode;

            // If enter key is pressed
           if (keyCode === 13) {
                scope.$apply(function () {
                    // Evaluate the expression
                    scope.$eval(attrs.dlEnterKey);
                });

                event.preventDefault();
            }
			
        });
    };
});

/* FUNCIONES PARA INTEGRACION CON GOOGLE (ARPIS)*/
function cargaAutocompleteDirecciones(arpis_dir_google){
	console.log("estoy en la funcion cargaAutocompleteDirecciones con el valor " + arpis_dir_google);
	arpis_utiliza_api_dir_google = arpis_dir_google;

	if(arpis_utiliza_api_dir_google ){ 
		console.log("mostrando api google");
		$('#direccion').attr('readonly', false);
		$('#comuna').attr('readonly', false);
		$('#ciudad').attr('readonly', false);
		$('#region').attr('readonly', false);
	  
	}else{ 
		$(".buscardir").hide();
		$('#direccion').attr('readonly', false);
		$('#comuna').attr('readonly', false);
		$('#ciudad').attr('readonly', false);
		$('#region').attr('readonly', false);
	}
	console.log("cargando autocomplete");
	// Cree el objeto de autocompletado, restringiendo la búsqueda
	  autocomplete = new google.maps.places.Autocomplete(
		 (document.getElementById('dir_autocomplete')),
		  { types: ['geocode']
			,componentRestrictions: {country: "cl"}
			});
	// Cuando el usuario selecciona una dirección en el menú desplegable
		console.log("agregando listener");
	  google.maps.event.addListener(autocomplete, 'place_changed', function() {
		fillInAddress();
	  });

}

function fillInAddress() {

  var place = autocomplete.getPlace();

  
  document.getElementById('direccion').value = '';
  document.getElementById('comuna').value = '';
  document.getElementById('ciudad').value = '';
  document.getElementById('region').value = '';
    

  // Recibe cada componente de la dirección de los lugares más detalles
  // y llena el campo correspondiente en el formulario.
	var dir_numero= "";
	var dir_calle= "";
	for (var i = 0; i < place.address_components.length; i++) {
		var addressType = place.address_components[i].types[0];
		if (componentForm[addressType]) {
			var val = place.address_components[i][componentForm[addressType]];

			switch(addressType) {
			  case 'street_number':
				dir_numero = val;
				break;
			  case 'route':
				dir_calle = val;
				break;
			  case 'administrative_area_level_3':
				document.getElementById('comuna').value = val;
				break;	
			  case 'administrative_area_level_2':
				document.getElementById('ciudad').value = val;
				break;
			  case 'administrative_area_level_1':
				document.getElementById('region').value = val;
				break;	
			  default:
				// code block
			}
		}
	}
	document.getElementById('direccion').value = dir_calle + " " + dir_numero;
  
}
/* END FUNCIONES PARA INTEGRACION CON GOOGLE (ARPIS)*/

function funcionCambioTipoCliente()
    {
        var selectElement = document.getElementById("TipoCliente");
        var selectedOption = selectElement.options[selectElement.selectedIndex].value;
        var selectElementTipoDOc = document.getElementById("itemPosFlag1");
        var selectedOptionTipoDOc = selectElementTipoDOc.options[selectElementTipoDOc.selectedIndex].value;
        selectedOptionTipoDOc = selectedOptionTipoDOc.substring(0,2);

        var inputdireccion = document.getElementById("direccion");
        var inputcomuna = document.getElementById("comuna");
        var inputciudad = document.getElementById("ciudad");
		var inputregion = document.getElementById("region");
        var inputnotas = document.getElementById("notas");

        if ((selectedOption=='E') || (selectedOptionTipoDOc=='33') || (selectedOptionTipoDOc=='61'))
        {
            if(selectedOption=='E'){
                document.getElementById('notas').value='';
				document.getElementById('apellido').value=' ';
				var contenidoHTML = "Razon Social";
				var div = document.getElementById("div_nombre");
				div.innerHTML = contenidoHTML;
				var div2 = document.getElementById("div_apellido_label");
				div2.style.display = "none";
				var div3 = document.getElementById("div_apellido_field");
				div3.style.display = "none";
				
			}else{
				document.getElementById('notas').value='Persona Natural';
				document.getElementById('apellido').value='';
					var contenidoHTML = "Nombre";
					var div = document.getElementById("div_nombre");
					div.innerHTML = contenidoHTML;
					var div2 = document.getElementById("div_apellido_label");
					div2.style.display = "block";
					var div3 = document.getElementById("div_apellido_field");
					div3.style.display = "block";
			}		
				inputdireccion.setAttribute("required", "");
				inputcomuna.setAttribute("required", "");
				inputciudad.setAttribute("required", "");
				inputregion.setAttribute("required", "");
				inputnotas.setAttribute("required", "");
        }
        else{
				if(selectedOption=='PN'){
					document.getElementById('notas').value='Persona Natural';
					document.getElementById('apellido').value='';
					var contenidoHTML = "Nombre";
					var div = document.getElementById("div_nombre");
					div.innerHTML = contenidoHTML;
					var div2 = document.getElementById("div_apellido_label");
					div2.style.display = "block";
					var div3 = document.getElementById("div_apellido_field");
					div3.style.display = "block";
				}else{
					var contenidoHTML = "Razon Social";
					document.getElementById('apellido').value=' ';
					var div = document.getElementById("div_nombre");
					div.innerHTML = contenidoHTML;
					var div2 = document.getElementById("div_apellido_label");
					div2.style.display = "none";
					var div3 = document.getElementById("div_apellido_field");
					div3.style.display = "none";
				}	
				inputdireccion.removeAttribute("required");
				inputcomuna.removeAttribute("required");
				inputciudad.removeAttribute("required");
				inputregion.removeAttribute("required");
				inputnotas.removeAttribute("required");
        }
    }


function formatearRut(rut) {
  // Eliminar caracteres especiales y espacios en blanco
  rut = rut.replace(/[^0-9kK]+/g, '');

  // Separar el número verificador del resto del RUT
  var cuerpo = rut.slice(0, -1);
  var digitoVerificador = rut.slice(-1).toUpperCase();

  // Formatear el cuerpo del RUT con guión
  var rutFormateado = cuerpo + '-' + digitoVerificador;

  return rutFormateado;
}

prismApp.controller("ValidarClienteCtrl", ["$http", "$scope", "$window", "$q", "DocumentPersistedData", "ExternalDataService", "ModelService", "$state", "$stateParams", "$timeout", "$log", "NotificationService", "PrismUtilities", "prismSessionInfo", "$rootScope","Toast", function ($http, $scope, $window, $q, DocumentPersistedData, ExternalDataService, ModelService, $state, $stateParams, $timeout, $log, NotificationService, PrismUtilities, o, e, Toast) {
    var deferred = $q.defer();

    $scope.buildQueryVC = function ($event) {
        var strSearchType = $scope.searchType;
        var strDocumentIdClient = $scope.form.searchFilter;
        
	var filter ='';
	if (strSearchType == 'fullname')
	   filter = 'fullname,lk,' + strDocumentIdClient + '*';
	else
    {
        strDocumentIdClient= formatearRut(strDocumentIdClient);
        document.getElementById('notas').value='Persona Natural';
        funcionCambioTipoCliente();

        if ((strDocumentIdClient.indexOf('-')==-1) && (strDocumentIdClient.length>1))

            $scope.$parent.form.searchFilter=strDocumentIdClient;

            filter = 'info1,lk,' + strDocumentIdClient + '*';
    }
           
        ModelService.get('Customer', {
                filter: filter
            })
            .then(function (customers) {
                $scope.customers = customers;
                if (customers.length > 0) {
		    if (strDocumentIdClient.length>0)
		    	if (strDocumentIdClient.substring(strDocumentIdClient.length-1)!='*')
		    		$scope.form.searchFilter=strDocumentIdClient + '*';
		    formDialog.closeForm('ValidarClienteForm');
                    $scope.buildQuery($event);
                } else {
                    $scope.form.searchFilter.disable = true;
                    formDialog.setDocumentId(strDocumentIdClient);
                    formDialog.openForm('ValidarClienteForm');
					
					
					/*VERIFICACION para datos locales cuando se utilizan muchas tiendas apuntando a un solo webclient ARPIS*/
					var arpis_dataConfiguracion;
					var arpis_dir_google_local = arpis_dir_google;
					ModelService.get('Proxy').then(function(datawk){
							workstation_name= datawk[0]['workstation_name'];
							ModelService.get('Proxy',{filter:'workstation_name,eq,'+ workstation_name,cols:'sid'}).then(function(data){
								ModelService.get('ProxyExtension',{proxy_sid:data[0].sid,cols:'*'}).then(function(datas){
									if(datas[0] === undefined || datas[0] === "undefined" || datas[0] === "" ){
										arpis_dir_google_local = arpis_dir_google;
										cargaAutocompleteDirecciones(arpis_dir_google_local);
									}else{
										vyv_dataConfiguracion = datas[0]['configuration'];
										if(vyv_dataConfiguracion === undefined || vyv_dataConfiguracion === "undefined" || vyv_dataConfiguracion === "" ){
											arpis_dir_google_local = arpis_dir_google;	
											cargaAutocompleteDirecciones(arpis_dir_google_local);
										}else{
											var lisconfiguration = JSON.parse(datas[0]['configuration']);
											try{
												var vyv_utiliza_api_google_proxy = lisconfiguration.UtilizaApiGoogle;
												if(vyv_utiliza_api_google_proxy == undefined || vyv_utiliza_api_google_proxy == "undefined" || vyv_utiliza_api_google_proxy === undefined || vyv_utiliza_api_google_proxy === "undefined" || vyv_utiliza_api_google_proxy === "" ){
													arpis_dir_google_local = arpis_dir_google;
													cargaAutocompleteDirecciones(arpis_dir_google_local);									
												}else{	
													if(vyv_utiliza_api_google_proxy == "NO"){
														arpis_dir_google_local = false;
														cargaAutocompleteDirecciones(arpis_dir_google_local);
													}else{
														arpis_dir_google_local = true;
														cargaAutocompleteDirecciones(arpis_dir_google_local);
													}
												}
											} catch (error) {
												arpis_dir_google_local = true;
												cargaAutocompleteDirecciones(arpis_dir_google_local);
											}		
										}	
									}	
								})			
							})	
					}, function (error) {		
						console.log("error " + error);
					});					
					console.log("termine llamado al proxy");
					
					
					
					document.getElementById('nombre1').focus();
					/*END VERIFICACION para datos locales cuando se utilizan muchas tiendas apuntando a un solo webclient ARPIS*/
					
					
                }
            });

        deferred.resolve();
    };

    $scope.quickCustomer = function ($event) {
	//$scope.form.searchFilter.disable = true;
        formDialog.setDocumentId(formatearRut(strDocumentIdClient));
        formDialog.openForm('ValidarClienteForm');
        deferred.resolve();
    };

    $scope.GuardarCliente = function ($event) {
        var nomb = document.getElementById('nombre1').value;
        var apel = document.getElementById('apellido').value;
        var cedu = formatearRut(document.getElementById('info1').value.toUpperCase());
        var notas = document.getElementById('notas').value;
        var direc = document.getElementById('direccion').value
        var comuna = document.getElementById('comuna').value;
	    var ciudad = document.getElementById('ciudad').value;
		var region = document.getElementById('region').value;

        var inputdireccion = document.getElementById("direccion");
        var inputcomuna = document.getElementById("comuna");
        var inputciudad = document.getElementById("ciudad");
		var inputregion = document.getElementById("region");
        var inputnotas = document.getElementById("notas");

        var selectElementTipoCliente = document.getElementById("TipoCliente");
        var selectedOptionTipoCliente = selectElementTipoCliente.options[selectElementTipoCliente.selectedIndex].value;
	

        //var ddlSexo = document.getElementById("sexo");
        //var selectedValueSexo = ddlSexo.options[ddlSexo.selectedIndex].value;
        //var ddlTipoCliente = document.getElementById("tipoCliente");
        //var selectedValueTipoCliente = ddlTipoCliente.options[ddlTipoCliente.selectedIndex].value;
        var msgValidation = "El (los) siguiente(s) campo(s) es(son) requerido(s): ";
        var msgValidationTipoIdentidad = ". \nEl campo RUT debe contener solo ";
        var blnTodoOk = true;

        if (nomb == "") {
            msgValidation += "\n * Nombre";
            blnTodoOk = false;
        }
        if (apel == "") {
            msgValidation += "\n * Apellido";
            blnTodoOk = false;
        }
        if (cedu == "") {
            msgValidation += "\n * Cédula";
            blnTodoOk = false;
        }
		if ((direc == "") && (inputdireccion.hasAttribute("required"))) {
            msgValidation += "\n * Direccion";
            blnTodoOk = false;
        }

		if ((comuna == "") && (inputcomuna.hasAttribute("required"))) {
				msgValidation += "\n * Comuna";
				blnTodoOk = false;
			}
		if ((ciudad == "") && (inputciudad.hasAttribute("required"))){
				msgValidation += "\n * Ciudad";
				blnTodoOk = false;
			}
		if ((region == "") && (inputregion.hasAttribute("required"))){
				msgValidation += "\n * Region";
				blnTodoOk = false;
			}	
		if ((notas == "") && (inputnotas.hasAttribute("required"))){
				msgValidation += "\n * Giro";
				blnTodoOk = false;
			}

		if (direc.length > 40) {
            msgValidation += ". \nEl campo Direccion no puede ser mayor a 40 caracteres. ";
                blnTodoOk = false;
         }	

            info1.value = formatearRut(info1.value);
  
            var strDigitoRUT = info1.value.substr(-1).toUpperCase();
            if (info1.value.length > 10) {
            msgValidation += ". \nEl campo RUT no puede ser mayor a 10 caracteres. ";
                blnTodoOk = false;
            } else if (info1.value.length < 7) {
            msgValidation += ". \nEl campo RUT no puede ser menor a 7 caracteres. ";
                blnTodoOk = false;

            } else {
                var numbers = /^[-+]?[0-9]+$/;
                if (!info1.value.substring(0, info1.value.length - 2).match(numbers)) {
                    msgValidation += msgValidationTipoIdentidad + "numeros. Solo en el Dígito Verificador puede haber una K.";
                    blnTodoOk = false;
                } else {
                    var intRUT = info1.value.substring(0, info1.value.length - 2);
                    var Digito;
                    var Contador = 2;
                    var Multiplo;
                    var Acumulador = 0;
                    var RutDigito;

                    while (intRUT != 0) {
                        var parteentera = (intRUT % 10);
                        Multiplo = parteentera * Contador;
                        Acumulador = Acumulador + Multiplo;
                        intRUT = Math.floor(intRUT / 10);
                        Contador = Contador + 1;
                        if (Contador == 8) {
                            Contador = 2;
                        }

                    }
                    Digito = 11 - (Acumulador % 11);
                    RutDigito = Digito.toString().trim();
                    if (Digito == 10) {
                        RutDigito = "K";
                    }
                    if (Digito == 11) {
                        RutDigito = "0";
                    }
                    if (strDigitoRUT == RutDigito) {
                        info1.value = cedu;

                    } else {
						msgValidation += "Dígito Verificador del RUT no corresponde.";
                        blnTodoOk = false;
                    }
                }

            }


        if (blnTodoOk) msgValidation = "";

        if (document.getElementById('correo').validity.patternMismatch) {
            msgValidation += "\n Formato de correo inválido.";
            blnTodoOk = false;
        }
        if (blnTodoOk) {
            //Validar si el customerID ya existe en PRISM

            var customer = ModelService.create('Customer');
            customer.first_name = nomb;
            customer.last_name = apel;
            customer.info1 = cedu;
            customer.info2 = selectedOptionTipoCliente;
            document.getElementById('info1').value=cedu;
            $scope.info1Value=cedu;
            $scope.$parent.form.searchFilter=cedu;
	    try {
				customer.customer_id= cedu.split('-')[0];
			} catch (error) {
				customer.customer_id= cedu.replace('-','').replace('K','').replace('k','');
			}

            filter = 'customer_id,eq,' + customer.customer_id;
            //Validar si el customerID ya existe en PRISM
            ModelService.get('Customer', {
                filter: filter
            })
            .then(function (customers) {
                if (customers.length>0)
                {
                    NotificationService.addAlert("No se puede crear el cliente porque ya este ID existe con otro RUT", '1185');
                    
                }
                else//crea el usuario
                {
                    //if (notas != "")
                    //    customer.Notes = notas;
                    //else
                    //    customer.Notes='Persona Natural';

                    var blnnewAdd = false;
                    var blnnewEml = false;
                    var blnnewPhn = false;
                    var blnnewPhnO = false;
                    var tflag = 0;

                    var newAdd = ModelService.create('Address');
                    newAdd.field = document.getElementById('direccion').value;

                    var addType = null;
                    if (newAdd.field != "") {
                        blnnewAdd = true;
                        tflag++;
                        ModelService.get("Addresstype", {
                            cols: "sid,type_name",
                            filter: "subsidiary_sid,eq," + o.get().subsidiarysid,
                            sort: "type_name,ASC"
                        }).then(function (t) {
                            addType=t;
                        });
                        newAdd.Address_Line_1 = newAdd.field;
                        //var comuna = document.getElementById('comuna').value;
                        //var ciudad = document.getElementById('ciudad').value;
                        if (comuna != "")
                            newAdd.Address_Line_2 = comuna;
                        if (ciudad != "")
                            newAdd.Address_Line_3 = ciudad;
                        if (region != "")
                            newAdd.Address_Line_4 = region;
                        if (notas != "")
                            newAdd.Address_Line_6 = notas;
                        else
                            newAdd.Address_Line_6='Persona Natural';
                        newAdd.Country_Code="CHL";
                        //if (selectedValueSexo != "")
                        //   newAdd.Address_Line_4 = selectedValueSexo;
                        //if (selectedValueTipoCliente != "")
                        //    newAdd.Address_Line_5 = selectedValueTipoCliente;
                        newAdd.Primary_Flag = true;
                        newAdd.active = true;
                    }
					else
					{
                        blnnewAdd = true;
                        tflag++;
                        ModelService.get("Addresstype", {
                            cols: "sid,type_name",
                            filter: "subsidiary_sid,eq," + o.get().subsidiarysid,
                            sort: "type_name,ASC"
                        }).then(function (t) {
                            addType=t;
                        });
                        
                        if (notas != "")
                            newAdd.Address_Line_6 = notas;
                        else
                            newAdd.Address_Line_6='Persona Natural';
                        newAdd.Country_Code="CHL";
                        newAdd.Primary_Flag = true;
                        newAdd.active = true;
                    }
					

                    var newEml = ModelService.create('Email');
                    newEml.field = document.getElementById('correo').value;

                    var emlType = null;
                    if (newEml.field != "") {
                        blnnewEml = true;
                        tflag++;
                        ModelService.get("Emailtype", {
                            cols: "sid,email_type",
                            filter: "sbs_sid,eq," + o.get().subsidiarysid,
                            sort: "email_type,asc"
                        }).then(function (t) {
                            emlType = t;
                        });
                        newEml.Email_Address = newEml.field;
                        newEml.Primary_Flag = true;

                    }

                    var newPhn = ModelService.create('Phone');
                    newPhn.field = document.getElementById('telefono').value;

                    var newPhnO = ModelService.create('Phone');
                    newPhnO.field = document.getElementById('telefonoO').value;
                    var phnType = null;
                    if ((newPhn.field != "") || (newPhnO.field != "")) {
                        blnnewPhn = true;
                        tflag++;
                        ModelService.get("Phonetype", {
                            cols: "sid,phone_type",
                            filter: "sbs_sid,eq," + o.get().subsidiarysid,
                            sort: "phone_type,asc"
                        }).then(function (t) {
                            phnType = t;
                        });
                        if (newPhn.field != "") {
                        newPhn.Phone_No = newPhn.field;
                        newPhn.Primary_Flag = true;
                        }
                        if (newPhnO.field != "") {
                            blnnewPhnO = true;
                            tflag++;
                            newPhnO.Phone_No = newPhnO.field;
                        }
                    }

                    var nflag = 0;
                    var cust_sid = "";
                    var promise = customer.insert().then(function (data) {
                            console.log(customer.sid);
                            cust_sid = customer.sid;
							n = {
								data: [{
									customerSID: cust_sid
								}]
							};
							$http.post("api/common?action=CentralCopyCustomerToCentral", n).then(function (e) {
								$http.post("api/common?action=CentralCopyCustomerFromCentral", n).then(function (e) {
									
									setTimeout(function() {
										if (blnnewAdd) {
											newAdd.Address_Type_SID = PrismUtilities.responseParser(addType)[0].sid;
											customer.addAddress(newAdd);
											nflag = 1;
										}
										if (blnnewPhn) {
											newPhn.Phone_Type_SID = PrismUtilities.responseParser(phnType)[0].sid;
											if (nflag == 0) {
												customer.addPhone(newPhn);
												nflag = 2;
											}
										}
										if (blnnewEml) {
											newEml.Email_type_SID = PrismUtilities.responseParser(emlType)[0].sid;
											if (nflag == 0) {
												customer.addEmail(newEml);
												nflag = 3;
											}
										}
										if (blnnewPhnO) {
											newPhnO.Phone_Type_SID = PrismUtilities.responseParser(phnType)[1].sid;
											if (nflag == 0) {
												customer.addPhone(newPhnO);
												nflag = 4;
											}
										}
										
										promise.then(function () {

											if (tflag > 1) {
												ModelService.get('Customer', {
													sid: cust_sid
												}).then(function (data) {
													var newCust = data[0];
													if (blnnewPhn && (nflag != 2)) {
														newCust.addPhone(newPhn);
														nflag = 2;
													} else {
														if (blnnewEml && (nflag != 3)) {
															newCust.addEmail(newEml);
															nflag = 3;
														} else {
															if (blnnewPhnO) {
																newCust.addPhone(newPhnO);
																nflag = 4;
															}
														}
													}
												});
												if (tflag > 2) {
													ModelService.get('Customer', {
														sid: cust_sid
													}).then(function (data) {
														var newCust = data[0];
														if (blnnewEml && (nflag != 3)) {
														newCust.addEmail(newEml);
														nflag = 3;
														} else {
															if (blnnewPhnO) {
																newCust.addPhone(newPhnO);
																nflag = 4;
															}
														}
													});
												}
												if (tflag == 4) {
													ModelService.get('Customer', {
														sid: cust_sid
													}).then(function (data) {
														var newCust = data[0];
														newCust.addPhone(newPhnO);
														nflag = 4;
													});
												}
											}
											$scope.buildQuery($event);
											document.getElementById('nombre1').value = "";
											document.getElementById('apellido').value = "";
											document.getElementById('direccion').value = "";
											document.getElementById('ciudad').value = "";
											document.getElementById('comuna').value = "";
											document.getElementById('region').value = "";
											document.getElementById('correo').value = "";
											document.getElementById('telefono').value = "";
											document.getElementById('telefonoO').value = "";
											//ddlSexo.selectedIndex = 0;
											//ddlTipoCliente.selectedIndex = 0;
										});
									}, 1500);
									
									
								}, function (e) {
										NotificationService.addAlert("No se pudo replicar el cliente a centrals", 'Error');
								});
							}, function (e) {
								NotificationService.addAlert("No se pudo replicar el cliente a centrals", 'Error');
							});
								
							
                            
                        },
                        function () {
                            NotificationService.addAlert("No se pudo crear el cliente", '1185');
                        });
                    

                    formDialog.closeForm('ValidarClienteForm');
                    deferred.resolve();
                }
            });

            

        } else {
            NotificationService.addAlert(msgValidation, '1185');
        }
    };

    $scope.FormatearInfo1 = function($event){
        var RUT_Ori = $scope.field.service.active.info1;
		var RUT = $scope.field.service.active.info1;
        RUT= formatearRut(RUT);
         var blnTodoOk=true;
         var msgValidation="";

        var strDigitoRUT = RUT.substr(-1).toUpperCase();
            if (RUT.length > 10) {
            msgValidation = "El campo RUT no puede ser mayor a 10 caracteres. ";
                blnTodoOk = false;
            } else if (RUT.length < 7) {
            msgValidation = "El campo RUT no puede ser menor a 7 caracteres. ";
                blnTodoOk = false;
            } else {
                var numbers = /^[-+]?[0-9]+$/;
                if (!RUT.substring(0, RUT.length - 2).match(numbers)) {
                    msgValidation = "El campo RUT debe contener solonumeros. Solo en el Dígito Verificador puede haber una K.";
                    blnTodoOk = false;
                } else {
                    var intRUT = RUT.substring(0, RUT.length - 2);
                    var Digito;
                    var Contador = 2;
                    var Multiplo;
                    var Acumulador = 0;
                    var RutDigito;

                    while (intRUT != 0) {
                        var parteentera = (intRUT % 10);
                        Multiplo = parteentera * Contador;
                        Acumulador = Acumulador + Multiplo;
                        intRUT = Math.floor(intRUT / 10);
                        Contador = Contador + 1;
                        if (Contador == 8) {
                            Contador = 2;
                        }

                    }
                    Digito = 11 - (Acumulador % 11);
                    RutDigito = Digito.toString().trim();
                    if (Digito == 10) {
                        RutDigito = "K";
                    }
                    if (Digito == 11) {
                        RutDigito = "0";
                    }
                    if (strDigitoRUT == RutDigito) {
                        RUT = RUT_Ori;
                    } else {
						msgValidation = "Dígito Verificador del RUT no corresponde.";
                        blnTodoOk = false;
                    }
                }

            }
            if (blnTodoOk==false)
			{
				var element = document.getElementById('info1');
				element.focus();
				RUT = RUT_Ori;
				$scope.field.service.active.info1=formatearRut(RUT);
				document.getElementById('info1').value=formatearRut(RUT);
				Toast.Error('Validacion Cliente',msgValidation);
				blnTodoOk = true;
			}
        
        //if ((RUT.indexOf('-')==-1) && (RUT.length>1))
        $scope.field.service.active.info1=formatearRut(RUT);
		document.getElementById('info1').value=formatearRut(RUT);
		return false;
    }

    $scope.ValidarInfo2 = function($event){
        var info2 = $scope.field.service.active.info2;

        if ((info2!="PN") && (info2!="E"))
        {
            var element = document.getElementById('info2');
            element.focus();
            Toast.Error('Validacion Cliente',"Por favor complete el campo Tipo Cliente con los siguientes valores PN para personas naturales o E para Empresas");
        }
                

    }
    
}]);