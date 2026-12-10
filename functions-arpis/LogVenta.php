<?php
// TEKAPPY - Log de acciones del usuario en la pantalla de venta (POS)
// Recibe POST JSON desde plugins/TEKAPPY/LOGVENTA/LogVentaListener.js
// Escribe un archivo por documento:
//   ventas:      /logs/ventas/AAAA-MM-DD/venta_<sid>.txt
//   recepciones: /logs/recepciones/AAAA-MM-DD/recepcion_<sid>.txt  (tipo = 'recepcion')
//   transferencias: /logs/transferencias/AAAA-MM-DD/transferencia_<sid>.txt  (tipo = 'transferencia')
// No usa base de datos.

header('Content-Type: application/json; charset=utf-8');
date_default_timezone_set('America/Santiago'); // Chile

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
	http_response_code(405);
	echo json_encode(array('estado' => 'error', 'msg' => 'metodo no permitido'));
	exit;
}

$entrada = json_decode(file_get_contents('php://input'), true);
if (!is_array($entrada) || empty($entrada['accion'])) {
	http_response_code(400);
	echo json_encode(array('estado' => 'error', 'msg' => 'peticion sin contenido'));
	exit;
}

// Sanitiza: el sid de Prism es numerico; los textos se dejan en una sola linea.
// Eventos sin documento activo (ej. botones antes de iniciar venta) van a sin_documento.txt
$sid = preg_replace('/[^0-9]/', '', (string)(isset($entrada['sid']) ? $entrada['sid'] : ''));
$limpia = function ($v, $max = 500) {
	$v = str_replace(array("\r", "\n", "\t"), ' ', (string)$v);
	return substr($v, 0, $max);
};
$accion      = strtoupper($limpia(isset($entrada['accion']) ? $entrada['accion'] : '', 20));
$detalle     = $limpia(isset($entrada['detalle']) ? $entrada['detalle'] : '', 1000000); // completo (hasta 1 MB)
$usuario     = $limpia(isset($entrada['usuario']) ? $entrada['usuario'] : '', 60);
$tienda      = $limpia(isset($entrada['tienda']) ? $entrada['tienda'] : '', 20);
$workstation = $limpia(isset($entrada['workstation']) ? $entrada['workstation'] : '', 60);

// Tipo de documento: define carpeta, prefijo y encabezado
$tipos = array(
	'venta'     => array('carpeta' => 'ventas',      'prefijo' => 'venta_',     'titulo' => 'iniciando venta id: '),
	'recepcion' => array('carpeta' => 'recepciones', 'prefijo' => 'recepcion_', 'titulo' => 'iniciando recepcion/devolucion id: '),
	'transferencia' => array('carpeta' => 'transferencias', 'prefijo' => 'transferencia_', 'titulo' => 'iniciando transferencia id: '),
);
$tipo = isset($entrada['tipo']) && isset($tipos[$entrada['tipo']]) ? $entrada['tipo'] : 'venta';
$conf = $tipos[$tipo];

$dir = rtrim($_SERVER['DOCUMENT_ROOT'], '/\\') . '/logs/' . $conf['carpeta'] . '/' . date('Y-m-d');
if (!is_dir($dir)) {
	@mkdir($dir, 0775, true);
}
$archivo = $dir . ($sid === '' ? '/sin_documento.txt' : '/' . $conf['prefijo'] . $sid . '.txt');
$separador = str_repeat('*', 60);
$ahora = date('Y-m-d H:i:s');
$texto = '';

// Encabezado la primera vez que se escribe esta venta (venta nueva o retomada)
if ($sid !== '' && !file_exists($archivo)) {
	$texto .= $separador . PHP_EOL;
	$texto .= $conf['titulo'] . $sid . ' | tienda ' . $tienda . ' | ws ' . $workstation . ' | ' . $ahora . PHP_EOL;
	$texto .= $separador . PHP_EOL;
}

if ($accion !== 'INICIO') {
	$texto .= '[' . $ahora . '] [' . $usuario . '] [' . $accion . '] ' . $detalle . PHP_EOL;
}
if ($accion === 'FIN' || $accion === 'CANCELA') {
	$texto .= $separador . PHP_EOL;
}

if ($texto !== '') {
	file_put_contents($archivo, $texto, FILE_APPEND | LOCK_EX);
}

echo json_encode(array('estado' => 'ok'));
