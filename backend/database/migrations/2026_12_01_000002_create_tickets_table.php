<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tickets (docs/database.md). Sin borrados en cascada: el MVP no elimina registros (RN-11).
     */
    public function up(): void
    {
        Schema::create('tickets', function (Blueprint $table) {
            $table->id();
            $table->string('title', 150);
            $table->text('description');
            $table->string('status', 20)->default('open');
            $table->string('priority', 10)->default('medium');
            $table->foreignId('requester_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('assignee_id')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamp('resolved_at')->nullable();
            // Control de concurrencia optimista (DEC-011).
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();

            $table->index(['requester_id', 'created_at', 'id']);
            $table->index(['assignee_id', 'created_at', 'id']);
            $table->index(['status', 'created_at', 'id']);
            $table->index(['created_at', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tickets');
    }
};
