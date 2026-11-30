<?php

it('responde en la ruta de salud', function () {
    $this->get('/up')->assertOk();
});
