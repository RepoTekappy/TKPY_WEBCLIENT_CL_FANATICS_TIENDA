var controlRedondeo = ['ModelEvent', 'ModelService', 'Toast', '$state',
    function (ModelEvent, ModelService, Toast, $state) {
        var disponibles = [];

		var handlerBefore = function ($q, item) {
			console.log("handlerBefore Redondeo");
            var d = $q.defer();
            if (item.item_type == 1) {
				
				 ModelService.get('Document', {
                    sid: item.document_sid,
                    cols: '*,item.item_type,item.total_discount_reason,item.quantity,item.alu,item.price'
                })
                .then(function (invoiceDoc) {
                    var thisDocument = invoiceDoc[0];
					//console.log(thisDocument);
					console.log("Validando redondeo handlerBefore");
					for (let item_doc of thisDocument.items) {
						console.log(item_doc.alu);
						console.log(item.alu);
						if (item_doc.alu == item.alu) {
							console.log(item_doc);
							console.log(item_doc.price);
							console.log("Precio "+item_doc.price);
							var precio = item_doc.price;
							var resto = precio%10;
							var razon = item.discount_reason.replace("-ROUND","");
							if(resto > 0){
								var precioredondeado = precio - resto;
								console.log("Precio "+precioredondeado);
								item.manual_disc_type = 0;
								item.manual_disc_reason = razon+'-ROUND';
								item.manual_disc_value = precioredondeado;
								item.save();
							}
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
