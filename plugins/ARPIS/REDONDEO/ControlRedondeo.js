var controlRedondeo = ['ModelEvent', 'ModelService', 'Toast', '$state',
    function (ModelEvent, ModelService, Toast, $state) {
        var disponibles = [];

		// v1.6: NO redondea lineas con descuento de Promocion (disc_source 40) o Paquete (50).
		// Antes: el precio manual (-ROUND) sacaba la linea de la promocion y, en promos de 2 o mas
		// articulos (ej. 2 x $29.990 = 14.995 c/u), la otra linea perdia el descuento.
		var handlerBefore = function ($q, item) {
			console.log("handlerBefore Redondeo");
			var d = $q.defer();
			if (item.item_type != 1) {
				d.resolve();
				return d.promise;
			}
			ModelService.get('Document', {
				sid: item.document_sid,
				cols: '*,item.sid,item.item_type,item.total_discount_reason,item.quantity,item.alu,item.price'
			})
			.then(function (invoiceDoc) {
				var thisDocument = invoiceDoc[0];
				console.log("Validando redondeo handlerBefore");
				// la linea insertada: por sid; si no viene, por ALU (como antes)
				var item_doc = null;
				for (let it of (thisDocument.items || [])) {
					if (item.sid && it.sid == item.sid) { item_doc = it; break; }
				}
				if (!item_doc) {
					for (let it of (thisDocument.items || [])) {
						if (it.alu == item.alu) { item_doc = it; }
					}
				}
				if (!item_doc) {
					d.resolve();
					return;
				}
				var precio = item_doc.price;
				var resto = precio % 10;
				console.log("Precio " + precio + " resto " + resto);
				if (!(resto > 0)) {
					d.resolve();
					return;
				}
				ModelService.get('ItemDiscount', {
					document_sid: item.document_sid,
					doc_item_sid: item_doc.sid || item.sid,
					cols: 'disc_source,disc_reason'
				})
				.then(function (descuentos) {
					var conPromo = (descuentos || []).some(function (x) {
						return x.disc_source == 40 || x.disc_source == 50;
					});
					if (conPromo) {
						console.log("Redondeo: linea con promocion/paquete, no se redondea (" + item_doc.alu + " " + precio + ")");
					} else {
						var razon = String(item.discount_reason || item_doc.total_discount_reason || '').replace("-ROUND", "");
						var precioredondeado = precio - resto;
						console.log("Precio redondeado " + precioredondeado);
						item.manual_disc_type = 0;
						item.manual_disc_reason = razon + '-ROUND';
						item.manual_disc_value = precioredondeado;
						item.save();
					}
					d.resolve();
				}, function () {
					console.log("Redondeo: no se pudieron leer los descuentos de la linea, no se redondea");
					d.resolve();
				});
			}, function () {
				d.resolve();
			});
			return d.promise;
		};

        var handlerAfter = function ($q, item) {
			console.log("handlerAfter Redondeo");
            var d = $q.defer();
            if (item.item_type == 1) {
				 ModelService.get('Document', {
                    sid: item.document_sid,
                    cols: '*,item.item_type,item.total_discount_reason,item.quantity,item.alu,item.price'
                })
                .then(function (invoiceDoc) {
                    var thisDocument = invoiceDoc[0];
					console.log(thisDocument);
					console.log("Validando redondeo");
					for (let item_doc of thisDocument.items) {
						console.log(item_doc);
						console.log(item_doc.price);
						console.log("Precio "+item_doc.price);
						var precio = item_doc.price;
						var resto = precio%10;
						console.log("resto "+resto);
						if(resto > 0){
							var precioredondeado = precio - resto;
							console.log("Precio "+precioredondeado);
							item.manual_disc_type = 0;
							item.manual_disc_reason = item.discount_reason + ' REDONDEO';
							item.manual_disc_value = precioredondeado;
						}
					}	
					console.log("sali");
					
					d.resolve();
				
				}, function () {
                    d.resolve();
                });

            } else {
                d.resolve();
            }

            return d.promise;
        };



        var handlerBeforeSave = function ($q, item) {
			console.log("handlerBeforeSave");
            var d = $q.defer();
			if (item.item_type == 1) {
			  
			  setTimeout(function() {
						console.log("recargando");
						 $state.go($state.current, {}, {
								reload: true
							});
						}, 500);
			 
				d.resolve();
				
            } else {
                d.resolve();
            }
			return d.promise;
		}
		
		
		ModelEvent.addListener('item', 'onAfterInsert', handlerBefore);
       // ModelEvent.addListener('item', 'onAfterInsert', handlerAfter);
        ModelEvent.addListener('item', 'onBeforeSave', handlerBeforeSave);

    }
];

ConfigurationManager.addHandler(controlRedondeo);
