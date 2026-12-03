<?php

use Tests\TestCase;

/*
| Las pruebas de tests/Feature usan la aplicación Laravel completa (Tests\TestCase).
| Las de tests/Unit no arrancan el framework.
*/

pest()->extend(TestCase::class)->in('Feature');
