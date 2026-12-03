<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Se ejecuta solo de forma explícita (php artisan db:seed), nunca al iniciar los contenedores.
     */
    public function run(): void
    {
        $this->call(DemoSeeder::class);
    }
}
