var DescuentoCambio = ['ModelEvent', 'ModelService', 'Toast', '$state',
    function (ModelEvent, ModelService, Toast, $state) {
        var disponibles = [];

        var handlerBefore = function ($q, item) {
			console.log("handlerBefore");
            var d = $q.defer();
            if (item.item_type == 1) {
                var alu = '';
                ModelService.get('Document', {
                    sid: item.document_sid,
                    cols: 'item.item_type,item.total_discount_reason,item.quantity,item.alu,item.price'
                })
                .then(function (invoiceDoc) {
                    var thisDocument = invoiceDoc[0];


                    ModelService.get('Inventory', {
                        sid: item.invn_sbs_item_sid,
                        cols: 'alu'
                    })
                    .then(function (inventorItem) {
                        var thisItem = inventorItem[0];
						
                        alu = thisItem.alu;

                        //carga disponibles
                        disponibles = [];
                        for (let tempItem of thisDocument.items) {
                            if (tempItem.item_type == 2) {
                                disponibles.push(tempItem)
                            }
                        }

                        //descuenta ya utilizados
                        for (let tempItem of thisDocument.items) {
                            if (tempItem.total_discount_reason == 'CAMBIO') {
                                descuentaDisponible(tempItem)
                            }
                        }

                        if (item.item_type == 1) {
							console.log("es tipo 1");
                            for (let disp of disponibles) {
                                let qty = item.quantity;

                                if (alu == disp.alu) {
                                    if (disp.quantity >= qty) {
                                        item.manual_disc_type = 0;
                                        item.manual_disc_reason = 'CAMBIO';
                                        item.manual_disc_value = disp.price;
                                        d.resolve();
                                    } else {
                                        console.log('Cantidad insuficiente');
                                    }
                                }
                            }
                            d.resolve();
                        } else {

                            d.resolve();
                        }
                        d.resolve();
                    }, function () {
                        d.resolve();
                    }),
                    function () {
                        d.resolve();
                    };

                }, function () {
                    d.resolve();
                });
            } else {
                d.resolve();
            }

            return d.promise;
        };

        function descuentaDisponible(item) {

            for (let disp of disponibles) {

                let qty = item.quantity;

                if (item.alu == disp.alu) {

                    if (disp.quantity >= qty) {
                        disp.quantity = disp.quantity - qty;
                        qty = qty - qty;
                    } else {

                        disp.quantity = disp.quantity - disp.quantity;
                        qty = qty - disp.quantity;
                    }
                    console.log('desconto');
                }
            }

        };


        var DelPromo = function (link) {
            var p = $q.defer();
            $http({
                url: link,
                method: "delete",
                dataType: "json",
                data: {},
                headers: { "accept": "text/json; charset=utf-8;" }
            }).then((response) => {
                if (response.status == 200) {
                        p.resolve('DelOk');
                } else {
                        p.resolve('DelOk');
                }
            }).catch((err) => { p.reject(err) });
            return p.promise;
        };


        var handlerAfter = function ($q, item) {
			console.log("handlerAfter");
            var d = $q.defer();	
			if(item.discounts != undefined){
             if(item.discounts.length > 1){
                var descuentos =   item.discounts.filter(d => d.disc_reason === "CAMBIO");
				console.log(descuentos);
				if(descuentos.length != undefined){
					if(descuentos.length > 0){
					  for (let idx = 0; idx < descuentos.length; idx++) {
						  let result =  DelPromo(descuentos[idx].link);
						  results.push(result);
					  }
					  
					}
				}
				
				d.resolve();
				
             }else{ d.resolve(); }
			}else{ d.resolve(); }

            

            return d.promise;
        };

        var handlerBeforeSave = function ($q, item) {
			console.log("handlerBeforeSave");
            var d = $q.defer();
			if (item.item_type == 1) {	
				if (item.total_discount_reason == 'CAMBIO') {
					if (item.dirty.quantity != null) {
						ModelService.get('Document', {
							sid: item.document_sid,
							cols: 'item.item_type,item.total_discount_reason,item.quantity,item.alu,item.price'
						})
						.then(function (invoiceDoc) {
							var thisDocument = invoiceDoc[0];

							//carga disponibles
							disponibles = [];
							for (let tempItem of thisDocument.items) {
								if (tempItem.item_type == 2) {
									disponibles.push(tempItem)
								}
							}

							//descuenta ya utilizados
							for (let tempItem of thisDocument.items) {
								if (tempItem.total_discount_reason == 'CAMBIO') {
									descuentaDisponible(tempItem)
								}
							}

							if (item.item_type == 1) {
								for (let disp of disponibles) {
									let qty = item.quantity;

									if (item.alu == disp.alu) {
										if (disp.quantity >= qty) {
											d.resolve();
										} else {
											console.log('Cantidad insuficiente');
										}
									}
								}
							}

							Toast.Error('Cambio Error', 'Cantidad insuficiente.', 0, true);
							$state.go($state.current, {}, {
								reload: true
							})
							d.reject();

						}, function () {
							$state.go($state.current, {}, {
								reload: true
							})
							d.reject();
						});

					} else {

						Toast.Error('Cambio Error', 'Articulo con descuento Cambio no se puede editar.', 0, true);
						$state.go($state.current, {}, {
							reload: true
						})
						d.reject();
					};

				} else {
					d.resolve();
				}
			} else {
                d.resolve();
            }

            return d.promise;
        };

        ModelEvent.addListener('item', 'onBeforeInsert', handlerBefore);
        ModelEvent.addListener('item', 'onAfterInsert', handlerAfter);
        ModelEvent.addListener('item', 'onBeforeSave', handlerBeforeSave);

    }
];

ConfigurationManager.addHandler(DescuentoCambio);
