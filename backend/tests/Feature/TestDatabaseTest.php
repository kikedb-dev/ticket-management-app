<?php

// Protección: la suite nunca debe ejecutarse contra la base de desarrollo (docs/testing.md).
it('usa la base exclusiva de pruebas', function () {
    expect(config('database.default'))->toBe('mysql')
        ->and(config('database.connections.mysql.database'))->toBe('tickets_test');
});
