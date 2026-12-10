<?php 
require_once("Rest.php");
class Api extends Rest 
{  
	private $_conn = NULL;  
	private $_connCMS = NULL;  
	private $_metodo;  
	private $_argumentos; 
	
	public function __construct()
	{  
		header('Access-Control-Allow-Origin: *');
		header("Access-Control-Allow-Headers: *");
		header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE");
		header("Allow: GET, POST, PUT, DELETE");
		parent::__construct();  
		//$this->conectarDBOracle();  
		//$this->conectarDBOracleCms("127.0.0.1"); 
	} 
	private function conectarDBOracle() { 
		$db ="(DESCRIPTION=
					(ADDRESS=
					  (PROTOCOL=TCP)
					  (HOST=127.0.0.1)
					  (PORT=1521)
					)
					(CONNECT_DATA=
					  (SERVER=dedicated)
					  (SERVICE_NAME=RPROODS)
					)
				  )";
		$usuario_db = "RPS";
		$pwd_db = "s3ku01a";
		try
		{	
			$_conn = oci_connect($usuario_db, $pwd_db, $db);
			if ($_conn) 
			{    
				return $_conn;
			}
		}
		catch (PDOException $e) 
		{  
			var_dump(PDOException);
			echo 'Falló la conexión: ' . $e->getMessage();  
		}  
	}
	private function conectarDBOracleCms($ip) { 
		$db ="(DESCRIPTION=
					(ADDRESS=
					  (PROTOCOL=TCP)
					  (HOST=$ip)
					  (PORT=1521)
					)
					(CONNECT_DATA=
					  (SERVER=dedicated)
					  (SERVICE_NAME=RPROODS)
					)
				  )";
		$usuario_db = "cms";
		$pwd_db = "p3rsef0ne";
		try
		{	
			$_connCMS = oci_connect($usuario_db, $pwd_db, $db);
			if ($_connCMS) 
			{    
				return $_connCMS;
			}
		}
		catch (PDOException $e) 
		{  
			echo 'Falló la conexión: ' . $e->getMessage();  
		}  
	}
	
	private function devolverError($id) 
	{  
		$errores = array
		(  
			array('estado' => "error", "msg" => "petición no encontrada"),  
			array('estado' => "error", "msg" => "petición no aceptada"),  
			array('estado' => "error", "msg" => "petición sin contenido"),
			array('estado' => "error", "msg" => "Coordenadas no coinciden"),
			array('estado' => "error", "msg" => "Documento no fue encontrado"),
			array('estado' => "error", "msg" => "No se puede volver a inyectar un documento que ya se encuentra en Prism"),
			array('estado' => "error", "msg" => "El documento no posee items activos")
		);  
		return $errores[$id];  
	}
	public function procesarLLamada() 
	{  
		if (isset($_REQUEST['url'])) 
		{  
			//si por ejemplo pasamos explode('/','////controller///method////args///') el resultado es un array con elem vacios;
			//Array ( [0] => [1] => [2] => [3] => [4] => controller [5] => [6] => [7] => method [8] => [9] => [10] => [11] => args [12] => [13] => [14] => )
			$url = explode('/', trim($_REQUEST['url'])); 
			//con array_filter() filtramos elementos de un array pasando función callback, que es opcional.
			//si no le pasamos función callback, los elementos false o vacios del array serán borrados 
			//por lo tanto la entre la anterior función (explode) y esta eliminamos los '/' sobrantes de la URL
			$url = array_filter($url);  
			$this->_metodo = strtolower(array_shift($url));  
			$this->_argumentos = $url;  
			$func = $this->_metodo; 
			
			if ((int) method_exists($this, $func) > 0) 
			{  
				if (count($this->_argumentos) > 0) 
				{  
					call_user_func_array(array($this, $this->_metodo), $this->_argumentos);  
				} 
				else 
				{//si no lo llamamos sin argumentos, al metodo del controlador  
					call_user_func(array($this, $this->_metodo));  
				}  
			}  
			else 
			{  
				$this->mostrarRespuesta($this->convertirJson($this->devolverError(0)), 404);  
			}
		} {
			$this->mostrarRespuesta($this->convertirJson($this->devolverError(0)), 404); 
		}		
		 
	}
	private function convertirJson($data) 
	{  
		return json_encode($data);  
	} 
	private function getCoordenadas() 
	{  	
		if ($_SERVER['REQUEST_METHOD'] != "POST") 
		{  
			$this->mostrarRespuesta($this->convertirJson($this->devolverError(1)), 405);  
		}else{
			if (isset($_REQUEST['json'])) 
			{
				$dia_de_la_semana = date('N');
				
				
				$json =$_REQUEST['json'];
				$tienda =$_REQUEST['tienda'];
				$opcion =$_REQUEST['opcion'];
				$where = null;
				$array =json_decode($json, true);
				$contador = 0;
				foreach($array as $key => $val) {
					/*Para evitar que un usuario que no sepa la logica d elas coordenada obtenga una foto de la tarjeta se aplica el siguiente criterio
					en la primera coordena se le solicita al usuario que transforme en numero el dia de la semana donde 1 representa el lunes y 7 representa el domingo
					entonces si en la tarjeta impresa la coordenada es 20 y el dia es Lunes el usuario debera ingresar como primera coordena el 21
					el algoritomo de valicacion restara el dia de la semana para poder compararlo con el de la coordenada que se encuentra en la BBDD
					*/
					$contador = $contador + 1;
					if($contador == 1){
						$val = $val - $dia_de_la_semana;
					}	
					
					$where = $where."t.$key = $val AND ";
				}
				$where = substr($where,0,-4);
				
				$where = $where." AND t.ACTIVO = 'S'";
				$where = $where." AND p.ID_TARJETA = t.ID_TARJETA";
				$where = $where." AND (p.TIENDA = '$tienda' or p.TIENDA = '0')";
				$where = $where." AND p.ID_ACCION = '$opcion'";
				$where = $where." AND p.ACTIVO = 'S'";
				$where = $where." AND p.ID_ACCION = a.ID_ACCION";
				$where = $where." AND a.ACTIVO = 'S'";
				$where = $where." AND p.ID_USUARIO = u.ID_USUARIO";
				$where = $where." AND u.ACTIVO = 'S'";

				
				$conn = $this->conectarDBOracle();
				try {
					$stid = oci_parse($conn, "	SELECT count(*) estado, 
									CASE WHEN count(*) > 0 THEN 'Coordenadas correctas' 
									ELSE 'Error en coordenadas' 
									END msg 
									FROM REPORTUSER.TC_TARJETA t, REPORTUSER.TC_PERMISO p,REPORTUSER.TC_ACCION a,REPORTUSER.TC_USUARIO u
									WHERE ".$where);
									
					$r = oci_execute($stid);
					if (!$r) {
						$e = oci_error($stid);  // Para errores de oci_execute, pase el gestor de sentencia
						$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $e['message'])), 200); 	
					}
					$nrows = oci_fetch_all($stid, $res, null, null, OCI_FETCHSTATEMENT_BY_ROW);
					if($nrows  > 0)
					{
					   $this->mostrarRespuesta($this->convertirJson($res), 200); 
					}
					else
					{
						$this->mostrarRespuesta($this->convertirJson($this->devolverError(3)), 200); 		
					}
					
				} catch (Exception $e) {
					
				}	
							
									
			}else{
				$this->mostrarRespuesta($this->convertirJson($this->devolverError(2)), 200);
			}		
		}		
	}  	
	
	private function escribe_log($archivo,$texto){ 
		// Crea Logs/ si no existe y no corta el endpoint si no puede escribir (antes: fwrite(false) -> HTTP 500)
		try {
			if (!is_dir("Logs")) { @mkdir("Logs", 0777, true); }
			$ddf = @fopen("Logs/".date("Ymd")."_".$archivo.'.log','a'); 
			if ($ddf !== false) {
				fwrite($ddf,"[".date("r")."] $texto\r\n"); 
				fclose($ddf); 
			}
		} catch (Throwable $e) {
		}
	}
	
	private function getDirTiendas() 
	{  	
		try {
			$conn = $this->conectarDBOracle();
			$stid = oci_parse($conn, "	select controller_no store_no ,controller_name nombre,address direccion
										from RPS.controller
										where address is not null ");
							
			$r = oci_execute($stid);
			if (!$r) {
				$e = oci_error($stid);  // Para errores de oci_execute, pase el gestor de sentencia
				$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $e['message'])), 200); 	
			}
			$nrows = oci_fetch_all($stid, $res, null, null, OCI_FETCHSTATEMENT_BY_ROW);
			if($nrows  > 0)
			{
			   $this->mostrarRespuesta($this->convertirJson($res), 200); 
			}
			else
			{
				$this->mostrarRespuesta($this->convertirJson($this->devolverError(3)), 200); 		
			}
			
		} catch (Exception $e) {
			
		}			
	} 
	
	
	private function getCabVenta() 
	{  	
		try {
			if (isset($_REQUEST['numdocumento'])) 
			{
				$numdocumento =$_REQUEST['numdocumento'];
				
				$conn = $this->conectarDBOracle();
				$stid = oci_parse($conn, "	SELECT FOLIO,to_char(FECHA,'yyyy-mm-dd')||'T09:00:00.000-04:00' FECHA,PAYMENT,DOCUMENTO
											FROM REPORTUSER.HIST_VENTAS_V1
											WHERE FOLIO = '$numdocumento' 
											AND ROWNUM = 1 ");
								
				$r = oci_execute($stid);
				if (!$r) {
					$e = oci_error($stid);  // Para errores de oci_execute, pase el gestor de sentencia
					$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $e['message'])), 200); 	
				}
				$nrows = oci_fetch_all($stid, $res, null, null, OCI_FETCHSTATEMENT_BY_ROW);
				if($nrows  > 0)
				{
				   $stid2 = oci_parse($conn, "	SELECT 'S' EXISTE
												FROM RPS.DOCUMENT 
												WHERE TRACKING_NO = '$numdocumento' 
												AND ROWNUM = 1 ");
				   
				   $r2 = oci_execute($stid2);
					if (!$r2) {
						$e = oci_error($stid2);  // Para errores de oci_execute, pase el gestor de sentencia
						$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $e['message'])), 200); 	
					}
					$nrows2 = oci_fetch_all($stid2, $res2, null, null, OCI_FETCHSTATEMENT_BY_ROW);
				    
					if($nrows2  > 0)
					{
						$this->mostrarRespuesta($this->convertirJson($this->devolverError(5)), 200); 	
					}
					else
					{
						$this->mostrarRespuesta($this->convertirJson($res), 200); 
					}
				}
				else
				{
					$this->mostrarRespuesta($this->convertirJson($this->devolverError(4)), 200); 		
				}		
									
			}else{
				$this->mostrarRespuesta($this->convertirJson($this->devolverError(2)), 200);
			}
			
		} catch (Exception $e) {
			
		}			
	}

	
	
	private function getDetVenta() 
	{  	
		try {
			if (isset($_REQUEST['numdocumento'])) 
			{
				$numdocumento =$_REQUEST['numdocumento'];
				
				$conn = $this->conectarDBOracle();
				$stid = oci_parse($conn, "	SELECT V.FOLIO,V.SKU,V.ITEMPRICE,V.IVA,I.SID,V.QTY
											FROM REPORTUSER.HIST_VENTAS_V1 V, RPS.INVN_SBS_ITEM I
											WHERE V.FOLIO = '$numdocumento' 
											AND I.ALU = V.SKU
											");
								
				$r = oci_execute($stid);
				if (!$r) {
					$e = oci_error($stid);  // Para errores de oci_execute, pase el gestor de sentencia
					$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $e['message'])), 200); 	
				}
				$nrows = oci_fetch_all($stid, $res, null, null, OCI_FETCHSTATEMENT_BY_ROW);
				if($nrows  > 0)
				{
					$this->mostrarRespuesta($this->convertirJson($res), 200); 
				}
				else
				{
					$this->mostrarRespuesta($this->convertirJson($this->devolverError(6)), 200); 		
				}		
									
			}else{
				$this->mostrarRespuesta($this->convertirJson($this->devolverError(2)), 200);
			}
			
		} catch (Exception $e) {
			
		}			
	} 
	
	private function getEfectivo() 
	{  	
		try {
			if (isset($_REQUEST['sid'])) 
			{
				$sid =$_REQUEST['sid'];
				
				$conn = $this->conectarDBOracle();
				$stid = oci_parse($conn, "	select  NVL(sum(amount) -max(z.drawer_leave_amount),0) efectivo
											from RPS.zout_control z, RPS.drawer_event de,RPS.drawer_event_currency dec 
											where z.sid = '$sid'
											and de.sid = z.close_drawer_event_sid
											and dec.drawer_event_sid = de.sid
											and dec.tender_type = 0
											");
								
				$r = oci_execute($stid);
				if (!$r) {
					$e = oci_error($stid);  // Para errores de oci_execute, pase el gestor de sentencia
					$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $e['message'])), 200); 	
				}
				$nrows = oci_fetch_all($stid, $res, null, null, OCI_FETCHSTATEMENT_BY_ROW);
				if($nrows  > 0)
				{
					$this->mostrarRespuesta($this->convertirJson($res), 200); 
				}
				else
				{
					$this->mostrarRespuesta($this->convertirJson($this->devolverError(6)), 200); 		
				}		
									
			}else{
				$this->mostrarRespuesta($this->convertirJson($this->devolverError(2)), 200);
			}
			
		} catch (Exception $e) {
			
		}			
	} 
	
	private function ipTienda($store_sid) 
	{  	
		try {
			$conn = $this->conectarDBOracle();
			$stid = oci_parse($conn, "	select controller_name nombre,address direccion
										from RPS.controller
										where address is not null 
										and STORE_SID = '$store_sid' ");
							
			$r = oci_execute($stid);
			if (!$r) {
				$e = oci_error($stid);  // Para errores de oci_execute, pase el gestor de sentencia
				return "";	
			}
			$nrows = oci_fetch_all($stid, $res, null, null, OCI_FETCHSTATEMENT_BY_ROW);
			if($nrows  > 0)
			{
			   return $this->convertirJson($res); 
			}
			else
			{
				return "";		
			}
			
		} catch (Exception $e) {
			return "";
		}			
	} 
	

	
	private function getCierraVenta() 
	{  	
		try {
			if (isset($_REQUEST['numdocumento'])) 
			{
				$numdocumento =$_REQUEST['numdocumento'];
				$store_sid = $_REQUEST['store_sid'];
				$json_tienda = $this->ipTienda($store_sid);

				if($json_tienda != ""){
					$obj_json = json_decode($json_tienda, true);
					$obj_json2 = $obj_json[0];
					$ip = $obj_json2["DIRECCION"];
				}else{
					$ip = "127.0.0.1";
				}		
				
				$conn = $this->conectarDBOracleCms($ip);
				$stid = oci_parse($conn, "	UPDATE RPS.DOCUMENT
											SET STATUS = 4,
												DOC_NO = FISCAL_DOC_NO,
												TRACKING_NO = FISCAL_DOC_NO,
												INVC_POST_DATE = CREATED_DATETIME,
												MODIFIED_DATETIME = CURRENT_TIMESTAMP+ (24/3600) ,
												TENDER_TYPE = 0
											WHERE FISCAL_DOC_NO = '$numdocumento' 
											AND STATUS = 3
											AND ORIGIN_APPLICATION = 'HISTORICO'
											");
		
				$r = oci_execute($stid);
				if (!$r) {
					$e = oci_error($stid);  // Para errores de oci_execute, pase el gestor de sentencia
					$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $e['message'])), 200); 	
				}else {
						$stid = oci_parse($conn, "	UPDATE RPS.DOCUMENT_ITEM
													SET DIP_PRICE = PRICE,
														DIP_TAX_AMT = TAX_AMT
													WHERE DOC_SID IN (SELECT SID FROM RPS.DOCUMENT
																	WHERE FISCAL_DOC_NO = '$numdocumento' 
																	AND STATUS = 4
																	AND ORIGIN_APPLICATION = 'HISTORICO')
											    ");

						$r = oci_execute($stid);
					
						if (!$r) {
							$e = oci_error($stid);  // Para errores de oci_execute, pase el gestor de sentencia
							$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $e['message'])), 200); 	
						}else {
							$this->mostrarRespuesta($this->convertirJson(array('estado' => "ok", "msg" => "Proceso ejecutado exitosamente")), 200); 
						}
					}	
			}else{
				$this->mostrarRespuesta($this->convertirJson($this->devolverError(2)), 200);
			}
			
		} catch (Exception $e) {
			
		}			
	} 
	
	
	
	
	private function getDescuentoFuncCloudPromo() 
	{  	
		try {
			if ($_SERVER['REQUEST_METHOD'] != "POST") 
			{  
				$this->mostrarRespuesta($this->convertirJson($this->devolverError(1)), 405);  
			}else{
				if (isset($_REQUEST['json'])) 
				{
					$stringJson =$_REQUEST['json'];
					$objetoJson =json_decode($stringJson, true);
					$mensaje_cupon = $objetoJson['mensaje_cupon'];
					$cupon = $objetoJson['cupon'];
					
					$url = "https://prod.samsonite.cloud-promo.com/api/coupons/$cupon/employee/validate";
					
					$curl = curl_init();

					curl_setopt_array($curl, [
					CURLOPT_URL => $url,
					CURLOPT_RETURNTRANSFER => true,
					CURLOPT_ENCODING => "",
					CURLOPT_MAXREDIRS => 10,
					CURLOPT_TIMEOUT => 30,
					CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_1_1,
					CURLOPT_SSL_VERIFYPEER => false,
					CURLOPT_CUSTOMREQUEST => "POST",
					CURLOPT_POSTFIELDS => json_encode($mensaje_cupon, true),
					CURLOPT_HTTPHEADER => [
					"Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIzIiwic2VsZWN0ZWRSb2xlIjoiMiIsInNlbGVjdGVkUm9sZU5hbWUiOiJyb2xfYWRtaW5pc3RyYWRvciJ9.6niAeyChyX8YkYq9UCAOQTBN4H4u6zQp0xVIfOQ7uac",
					"Content-Type: application/json",
					"token: Bearer eyJhbGciOiJIUzI1NiJ9.eyJqdGkiOiJhcnBpc0pXVCIsInN1YiI6ImY4NGQyMzc2ZTM5MzIwZTQzMGU0OTIwYmNlMDM0MjVjIiwiYXV0aG9yaXRpZXMiOiJST0xfVVNFUiIsImlhdCI6MTY4NDYxNTU4NywiZXhwIjoxNjg0NzAxOTg3fQ.BnvItndYZS-HMzcvG1f4b0Mc92T6LX65A5F1XKUUFno"
					],
					]);

					$response = curl_exec($curl);
					$err = curl_error($curl);

					curl_close($curl);

					if ($err) {
					  $this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $err)), 200); 
					} else {
					  $this->mostrarRespuesta($this->convertirJson(array('estado' => "ok", "msg" => $response)), 200); 
					}
				}else{
					$this->mostrarRespuesta($this->convertirJson($this->devolverError(2)), 200);
				}		
			}
		} catch (Exception $e) {
			$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => "error")), 200); 
		}	
	} 
	
	
	private function getConsumeCloudPromo() 
	{  	
		try {
			if ($_SERVER['REQUEST_METHOD'] != "POST") 
			{  
				$this->mostrarRespuesta($this->convertirJson($this->devolverError(1)), 405);  
			}else{
				if (isset($_REQUEST['json'])) 
				{
					$stringJson =$_REQUEST['json'];
					$objetoJson =json_decode($stringJson, true);
					$mensaje_cupon = $objetoJson['mensaje_cupon'];
					$cupon = $objetoJson['cupon'];
					
					$url = "https://prod.samsonite.cloud-promo.com/api/coupons/$cupon/employee/complete";
					
					$curl = curl_init();

					curl_setopt_array($curl, [
					CURLOPT_URL => $url,
					CURLOPT_RETURNTRANSFER => true,
					CURLOPT_ENCODING => "",
					CURLOPT_MAXREDIRS => 10,
					CURLOPT_TIMEOUT => 30,
					CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_1_1,
					CURLOPT_SSL_VERIFYPEER => false,
					CURLOPT_CUSTOMREQUEST => "PATCH",
					CURLOPT_POSTFIELDS => json_encode($mensaje_cupon, true),
					CURLOPT_HTTPHEADER => [
					"Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIzIiwic2VsZWN0ZWRSb2xlIjoiMiIsInNlbGVjdGVkUm9sZU5hbWUiOiJyb2xfYWRtaW5pc3RyYWRvciJ9.6niAeyChyX8YkYq9UCAOQTBN4H4u6zQp0xVIfOQ7uac",
					"Content-Type: application/json",
					"token: Bearer eyJhbGciOiJIUzI1NiJ9.eyJqdGkiOiJhcnBpc0pXVCIsInN1YiI6ImY4NGQyMzc2ZTM5MzIwZTQzMGU0OTIwYmNlMDM0MjVjIiwiYXV0aG9yaXRpZXMiOiJST0xfVVNFUiIsImlhdCI6MTY4NDYxNTU4NywiZXhwIjoxNjg0NzAxOTg3fQ.BnvItndYZS-HMzcvG1f4b0Mc92T6LX65A5F1XKUUFno"
					],
					]);

					$response = curl_exec($curl);
					$err = curl_error($curl);

					curl_close($curl);

					if ($err) {
					  $this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $err)), 200); 
					} else {
					  $this->mostrarRespuesta($this->convertirJson(array('estado' => "ok", "msg" => $response)), 200); 
					}
				}else{
					$this->mostrarRespuesta($this->convertirJson($this->devolverError(2)), 200);
				}		
			}
		} catch (Exception $e) {
			$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => "error")), 200); 
		}	
	} 
	
	private function getReversaCloudPromo() 
	{  	
		try {
			if ($_SERVER['REQUEST_METHOD'] != "POST") 
			{  
				$this->mostrarRespuesta($this->convertirJson($this->devolverError(1)), 405);  
			}else{
				if (isset($_REQUEST['json'])) 
				{
					$stringJson =$_REQUEST['json'];
					$objetoJson =json_decode($stringJson, true);
					$mensaje_cupon = $objetoJson['mensaje_cupon'];
					$cupon = $objetoJson['cupon'];
					
					$url = "https://prod.samsonite.cloud-promo.com/api/coupons/$cupon/employee/reverse";
					
					$curl = curl_init();

					curl_setopt_array($curl, [
					CURLOPT_URL => $url,
					CURLOPT_RETURNTRANSFER => true,
					CURLOPT_ENCODING => "",
					CURLOPT_MAXREDIRS => 10,
					CURLOPT_TIMEOUT => 30,
					CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_1_1,
					CURLOPT_SSL_VERIFYPEER => false,
					CURLOPT_CUSTOMREQUEST => "PATCH",
					CURLOPT_POSTFIELDS => json_encode($mensaje_cupon, true),
					CURLOPT_HTTPHEADER => [
					"Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIzIiwic2VsZWN0ZWRSb2xlIjoiMiIsInNlbGVjdGVkUm9sZU5hbWUiOiJyb2xfYWRtaW5pc3RyYWRvciJ9.6niAeyChyX8YkYq9UCAOQTBN4H4u6zQp0xVIfOQ7uac",
					"Content-Type: application/json",
					"token: Bearer eyJhbGciOiJIUzI1NiJ9.eyJqdGkiOiJhcnBpc0pXVCIsInN1YiI6ImY4NGQyMzc2ZTM5MzIwZTQzMGU0OTIwYmNlMDM0MjVjIiwiYXV0aG9yaXRpZXMiOiJST0xfVVNFUiIsImlhdCI6MTY4NDYxNTU4NywiZXhwIjoxNjg0NzAxOTg3fQ.BnvItndYZS-HMzcvG1f4b0Mc92T6LX65A5F1XKUUFno"
					],
					]);

					$response = curl_exec($curl);
					$err = curl_error($curl);

					curl_close($curl);

					if ($err) {
					  $this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $err)), 200); 
					} else {
					  $this->mostrarRespuesta($this->convertirJson(array('estado' => "ok", "msg" => $response)), 200); 
					}
				}else{
					$this->mostrarRespuesta($this->convertirJson($this->devolverError(2)), 200);
				}		
			}
		} catch (Exception $e) {
			$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => "error")), 200); 
		}	
	} 

	private function updateDocFacturandoJS()
	{
		$conn = $this->conectarDBOracle();

		$sid = $_REQUEST['sid'];

		$sql = "UPDATE REPORTUSER.TKPY_PROCESO_FACTURACION SET FECHA_TERMINO = SYSDATE
			WHERE 
				doc_sid = :sid
		";

		$this->escribe_log("IntegracionFacturacion", "Sid actualizado con fecha final en tabla TKPY_PROCESO_FACTURACION : ".$sid);

		$stid = oci_parse($conn, $sql);
		oci_bind_by_name($stid, ":sid", $sid);

		$r = oci_execute($stid);

		$r = oci_execute($stid);
		if (!$r) {
			$e = oci_error($stid);  // Para errores de oci_execute, pase el gestor de sentencia
			$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $e['message'])), 200); 	
		}else{
			$this->mostrarRespuesta($this->convertirJson(array('estado' => "ok", "msg" =>"Registro Eliminado" )), 200); 
		}	
	}

	private function getDocFacturando(){
		try {
			$conn = $this->conectarDBOracle();
			$this->escribe_log("IntegracionFacturacion", "***************************************************");

			$sid = $_REQUEST['sid'];
			$this->escribe_log("IntegracionFacturacion", "VALIDANDO TABLA : TKPY_PROCESO_FACTURACION para SID: ".$sid);

			$sql = "
				SELECT 
					DOC_SID
				FROM 
					REPORTUSER.TKPY_PROCESO_FACTURACION 
				WHERE 
					doc_sid = :sid
			";

			$stid = oci_parse($conn, $sql);
			oci_bind_by_name($stid, ":sid", $sid);

			$r = oci_execute($stid);
			if (!$r) {
				$this->escribe_log("IntegracionFacturacion", "No se pudo ejecutar el proceso de validación de reproceso");
				return $this->mostrarRespuesta(
					$this->convertirJson(array('status' => "error", "msg" => "No se pudo ejecutar el proceso de validación de reproceso")),
					200
				);		
			}

			$nrows = oci_fetch_all($stid, $res, null, null, OCI_FETCHSTATEMENT_BY_ROW);

			// 2. Si encontró registros → error
			if ($nrows > 0) {
				$sql = "
					SELECT 
						*
					FROM 
						RPS.DOCUMENT 
					WHERE 
						doc_sid = :sid AND TRACKING_NO IS NOT NULL
				";

				$stid = oci_parse($conn, $sql);
				oci_bind_by_name($stid, ":sid", $sid);

				$r = oci_execute($stid);
				if (!$r) {
					$this->escribe_log("IntegracionFacturacion", "Entrando a validacion de segundos");
					// Obtener la fecha de inicio del proceso
					$sqlFecha = "
						SELECT ROUND((SYSDATE - CAST(FECHA_INICIO AS DATE)) * 86400) AS DIF_SEGUNDOS , FECHA_INICIO 
						FROM REPORTUSER.TKPY_PROCESO_FACTURACION
						WHERE DOC_SID = :sid
					";

					$stidFecha = oci_parse($conn, $sqlFecha);
					oci_bind_by_name($stidFecha, ":sid", $sid);
					oci_execute($stidFecha);

					$rowFecha = oci_fetch_assoc($stidFecha);
					$this->escribe_log("IntegracionFacturacion", "Fecha : ".$rowFecha['FECHA_INICIO']);
					$this->escribe_log("IntegracionFacturacion", "Diferencia segundos : ".$rowFecha['DIF_SEGUNDOS']);
					

					if ($rowFecha) {
                        $segundos =  $rowFecha['DIF_SEGUNDOS'];

						if ($segundos >= 40) {

							// Borrar el registro por timeout
							$sqlDel = "
								DELETE FROM REPORTUSER.TKPY_PROCESO_FACTURACION
								WHERE DOC_SID = :sid
							";

							$stidDel = oci_parse($conn, $sqlDel);
							oci_bind_by_name($stidDel, ":sid", $sid);
							oci_execute($stidDel, OCI_NO_AUTO_COMMIT);

							$this->escribe_log("IntegracionFacturacion", "Proceso eliminado por timeout de 40 segundos para SID $sid");
							return $this->mostrarRespuesta(
								$this->convertirJson(array('status' => "ok", "msg" => "pasaron 40 segundos, volviendo a facturar")), 200
							);	
						}else{
							$this->escribe_log("IntegracionFacturacion", "Este documento se encuentra en proceso de facturación, por favor espere unos segundos , si el error persiste por favor contactar a soporte");
							return $this->mostrarRespuesta(
								$this->convertirJson(array('status' => "error", "msg" => "Este documento se encuentra en proceso de facturación, por favor espere unos segundos , si el error persiste por favor contactar a soporte")), 200
							);
						}
					}else{
						$this->escribe_log("IntegracionFacturacion", "No se pudo ejecutar el proceso de validación de reproceso");
						return $this->mostrarRespuesta(
							$this->convertirJson(array('status' => "error", "msg" => "No se pudo ejecutar el proceso de validación de reproceso")),
							200
						);
					}
				}

				$nrows = oci_fetch_all($stid, $res, null, null, OCI_FETCHSTATEMENT_BY_ROW);
				if($nrows > 0){
					$this->escribe_log("IntegracionFacturacion", "Se encontraron campos de facturación");
					return $this->mostrarRespuesta(
						$this->convertirJson(array('status' => "ok", "msg" => "ok")), 200
					);

					
				}else{
					$this->escribe_log("IntegracionFacturacion", "Este documento se encuentra en proceso de facturación, por favor espere unos segundos , si el error persiste por favor contactar a soporte");
					return $this->mostrarRespuesta(
						$this->convertirJson(array('status' => "error", "msg" => "Este documento se encuentra en proceso de facturación, por favor espere unos segundos , si el error persiste por favor contactar a soporte")), 200
					);
				}
					
			}

			// 3. Si NO encontró registros → insertar
			$insertSql = "
				INSERT INTO REPORTUSER.TKPY_PROCESO_FACTURACION (DOC_SID, FECHA_INICIO, WORKSTATION_NO)
    			VALUES (:sid, SYSDATE, (SELECT workstation_no FROM rps.document WHERE sid = :sid))
			";

			$insertStid = oci_parse($conn, $insertSql);
			oci_bind_by_name($insertStid, ":sid", $sid);

			$insertResult = oci_execute($insertStid, OCI_NO_AUTO_COMMIT);

			if (!$insertResult) {
				oci_rollback($conn);
				$this->escribe_log("IntegracionFacturacion", "No se pudo guardar el documento");
				return $this->mostrarRespuesta(
					$this->convertirJson(array('status' => "error", "msg" => "No se pudo guardar el documento")),
					200
				);
			}

			oci_commit($conn);
			$this->escribe_log("IntegracionFacturacion", "sid guardado");
			// 4. Retornar OK
			return $this->mostrarRespuesta(
				$this->convertirJson(array('status' => "ok", "msg" => "sid guardado")), 200
			);
		} catch (Exception $e) {
			var_dump("Excepción:", $e->getMessage());
			return "";
		}			
	}

	private function getSidPendiente() {  	
		try {
			$conn = $this->conectarDBOracle();
			$sid = $_REQUEST['sid'];

			$this->escribe_log("IntegracionPendientes", "Inicio checkeo venta pendiente sid : ".$sid);

			$sql = "
				SELECT 
					DOC_SID,
					WORKSTATION_NO,
					CASE 
						WHEN WORKSTATION_NO = (SELECT workstation_no FROM rps.document WHERE sid = :sid)
							THEN 'MISMO_WS'
						ELSE 'OTRO_WS'
					END AS TIPO
				FROM REPORTUSER.TKPY_PROCESO_FACTURACION
				WHERE FECHA_TERMINO IS NULL
			";

			$stid = oci_parse($conn, $sql);
			oci_bind_by_name($stid, ":sid", $sid);

			$r = oci_execute($stid);
			if (!$r) {
				$this->escribe_log("IntegracionPendientes", "Error al ejecutar");

				return $this->mostrarRespuesta(
					$this->convertirJson(['status' => "error", "msg" => "Error al ejecutar"]), 
					200
				);
			}

			$res = [];
			oci_fetch_all($stid, $res, null, null, OCI_FETCHSTATEMENT_BY_ROW);

			$this->escribe_log("IntegracionPendientes", "Envio respuesta");
			return $this->mostrarRespuesta(
				$this->convertirJson($res), 
				200
			);

		} catch (Exception $e) {
			return $this->mostrarRespuesta(
				$this->convertirJson(['status' => "error", "msg" => "error"]), 
				200
			);
		}
	}

	private function getSidPendienteXworkstation() {  	
		try {
			$conn = $this->conectarDBOracle();
			$ws_no = $_REQUEST['ws_no'];

			$this->escribe_log("IntegracionPendientes", "Inicio checkeo venta pendiente en cierre. wokstation_no : ".$ws_no);
			$sql = "
				SELECT 
					DOC_SID,
					WORKSTATION_NO,
					CASE 
						WHEN WORKSTATION_NO = :ws_no
							THEN 'MISMO_WS'
						ELSE 'OTRO_WS'
					END AS TIPO
				FROM REPORTUSER.TKPY_PROCESO_FACTURACION
				WHERE FECHA_TERMINO IS NULL
			";

			$stid = oci_parse($conn, $sql);
			oci_bind_by_name($stid, ":ws_no", $ws_no);

			$r = oci_execute($stid);
			if (!$r) {
				$this->escribe_log("IntegracionPendientes", "Error al ejecutar");
				return $this->mostrarRespuesta(
					$this->convertirJson(['status' => "error", "msg" => "Error al ejecutar"]), 
					200
				);
			}

			$res = [];
			oci_fetch_all($stid, $res, null, null, OCI_FETCHSTATEMENT_BY_ROW);

			return $this->mostrarRespuesta(
				$this->convertirJson($res), 
				200
			);

		} catch (Exception $e) {
			$this->escribe_log("IntegracionPendientes", "Error error");
			return $this->mostrarRespuesta(
				$this->convertirJson(['status' => "error", "msg" => "error"]), 
				200
			);
		}
	}

	private function updateDocument() {  	
		try {
			$conn = $this->conectarDBOracle();
			$sid = $_REQUEST['sid'];
			$folio = $_REQUEST['folio'];
			$ted = $_REQUEST['ted'];

			$this->escribe_log("IntegracionFacturacion", "Actualizando document del sid : ".$sid);
			$sql = "UPDATE RPS.DOCUMENT SET TRACKING_NO = :folio, FISCAL_DOC_NO = :folio, DOC_NO = :folio , UDF_CLOB = :ted 
				WHERE 
					sid = :sid
			";

			$this->escribe_log("IntegracionFacturacion", "Ejecutando update : ".$sql);
			$this->escribe_log("IntegracionFacturacion", "sid : ".$sid);
			$this->escribe_log("IntegracionFacturacion", "folio : ".$folio);
			$this->escribe_log("IntegracionFacturacion", "ted : ".$ted);


			$stid = oci_parse($conn, $sql);
			oci_bind_by_name($stid, ":sid", $sid);
			oci_bind_by_name($stid, ":folio", $folio);
			oci_bind_by_name($stid, ":ted", $ted);

			$r = oci_execute($stid);

			if (!$r) {
				$e = oci_error($stid);  // Para errores de oci_execute, pase el gestor de sentencia
				$this->escribe_log("IntegracionFacturacion", "Error en update : ".$e['message']);
				$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $e['message'])), 200); 
					
			}else{
				$this->escribe_log("IntegracionFacturacion", "Registro actualizado correctamente");
				$this->mostrarRespuesta($this->convertirJson(array('estado' => "ok", "msg" =>"Registro actualizado" )), 200); 
			}

		} catch (Exception $e) {
			return $this->mostrarRespuesta(
				$this->convertirJson(['status' => "error", "msg" => "error"]), 
				200
			);
		}
	}
	
	/* =====================================================================
	 * TEKAPPY - LECTURA DE CONFIGURACION (v1.5)
	 * Llamada: POST /api-arpis/Api.php?url=getConfiguracionPrism&nombre=CONFIGURACION_CD
	 * Lee REPORTUSER.TKP_CONFIGURACION_PRISM por NOMBRE_CONFIGURACION (sin distinguir mayusculas).
	 * Si hay varias filas con el mismo nombre, prioriza la ACTIVA.
	 * Responde: {"estado":"ok","existe":true|false,"nombre":"...","valor":"...","activo":0|1}
	 * Solo lectura (SELECT con bind variable).
	 * ===================================================================== */
	private function getConfiguracionPrism()
	{
		$nombre = isset($_REQUEST['nombre']) ? strtoupper(trim($_REQUEST['nombre'])) : "";
		if ($nombre === "" || !preg_match('/^[A-Z0-9_]{1,100}$/', $nombre)) {
			$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => "nombre de configuracion invalido")), 200);
		}
		try {
			$conn = $this->conectarDBOracle();
			if (!$conn) {
				$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => "Sin conexion a BD")), 200);
			}
			$sql = "SELECT NOMBRE_CONFIGURACION, VALOR, NVL(ACTIVO, 0) AS ACTIVO
					  FROM REPORTUSER.TKP_CONFIGURACION_PRISM
					 WHERE UPPER(TRIM(NOMBRE_CONFIGURACION)) = :nombre
					 ORDER BY NVL(ACTIVO, 0) DESC";
			$stid = oci_parse($conn, $sql);
			oci_bind_by_name($stid, ":nombre", $nombre);
			if (!@oci_execute($stid)) {
				$e = oci_error($stid);
				$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $e['message'])), 200);
			}
			$row = oci_fetch_array($stid, OCI_ASSOC + OCI_RETURN_NULLS);
			oci_free_statement($stid);

			if (!$row) {
				$resp = array('estado' => "ok", 'existe' => false, 'nombre' => $nombre, 'valor' => null, 'activo' => 0);
			} else {
				$resp = array(
					'estado' => "ok",
					'existe' => true,
					'nombre' => $nombre,
					'valor'  => ($row['VALOR'] === null) ? null : trim($row['VALOR']),
					'activo' => (int)$row['ACTIVO']
				);
			}
			$this->mostrarRespuesta($this->convertirJson($resp), 200);
		} catch (Exception $e) {
			$this->mostrarRespuesta($this->convertirJson(array('estado' => "error", "msg" => $e->getMessage())), 200);
		}
	}
	/* ================ FIN TEKAPPY - LECTURA DE CONFIGURACION ================ */


}  

$api = new Api();
$api->procesarLLamada();  

?>