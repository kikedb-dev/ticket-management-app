<?php

namespace App\Enums;

/**
 * Idiomas admitidos en la interfaz. Español es el predeterminado (RN-15, DEC-010).
 */
enum Locale: string
{
    case Es = 'es';
    case En = 'en';
}
