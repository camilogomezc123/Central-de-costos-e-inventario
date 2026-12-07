<?php
// Estos scripts solo corren por consola o por la tarea programada del hosting, nunca por la web.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
