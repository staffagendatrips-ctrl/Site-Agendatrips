<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function responderContato(int $status, string $mensagem): never
{
    http_response_code($status);
    echo json_encode(['mensagem' => $mensagem], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    responderContato(405, 'Use o formulário de contato para enviar sua mensagem.');
}

if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') {
    responderContato(403, 'Envie sua mensagem pela página da Agendatrips.');
}

if (($_POST['empresa'] ?? '') !== '') {
    responderContato(400, 'Não foi possível enviar a mensagem.');
}

$nome = $_POST['nome'] ?? null;
$email = $_POST['email'] ?? null;
$mensagem = $_POST['mensagem'] ?? null;

if (!is_string($nome) || !is_string($email) || !is_string($mensagem)) {
    responderContato(422, 'Preencha o nome, o e-mail e a mensagem.');
}

$nome = trim($nome);
$email = trim($email);
$mensagem = trim($mensagem);

if ($nome === '' || $mensagem === '' || !preg_match('/\A[^\r\n\x00]{1,100}\z/u', $nome)
    || !preg_match('/\A.{1,2000}\z/us', $mensagem)
    || strlen($email) > 200 || preg_match('/[\r\n\x00]/', $email)
    || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    responderContato(422, 'Confira o nome, o e-mail e a mensagem e tente novamente.');
}

$cabecalhos = [
    'From' => 'Agendatrips <no-reply@agendatrips.tur.br>',
    'Reply-To' => $email,
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'quoted-printable',
];

$corpo = "Nome: {$nome}\r\nE-mail: {$email}\r\n\r\n{$mensagem}";
$assunto = 'Contato pelo site Agendatrips';

if (!function_exists('mail') || !@mail('agendatrips@gmail.com', $assunto, quoted_printable_encode($corpo), $cabecalhos)) {
    responderContato(503, 'Não foi possível enviar agora. Tente novamente em instantes.');
}

responderContato(200, 'Mensagem enviada. Obrigado pelo contato!');
