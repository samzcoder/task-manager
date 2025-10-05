import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

// Obtener tareas de un proyecto específico
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('projectId');

  if (!projectId) {
    return NextResponse.json({ message: 'El ID del proyecto es requerido' }, { status: 400 });
  }
  
  try {
    // Asegura que la tabla exista antes de consultarla (opcional pero seguro)
    await sql`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        status VARCHAR(50) NOT NULL CHECK (status IN ('todo', 'inprogress', 'done')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    const tasks = await sql`SELECT * FROM tasks WHERE project_id = ${Number(projectId)} ORDER BY created_at ASC`;
    return NextResponse.json(tasks, { status: 200 });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ message: 'Error al obtener tareas', error: errorMessage }, { status: 500 });
  }
}

// Crear una nueva tarea
export async function POST(request: Request) {
  try {
    const { content, projectId, status } = await request.json();
    if (!content || !projectId || !status) {
      return NextResponse.json({ message: 'Contenido, ID del proyecto y estado son requeridos' }, { status: 400 });
    }
    await sql`INSERT INTO tasks (content, project_id, status) VALUES (${content}, ${Number(projectId)}, ${status})`;
    return NextResponse.json({ message: 'Tarea creada con éxito' }, { status: 201 });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ message: 'Error al crear la tarea', error: errorMessage }, { status: 500 });
  }
}

// Actualizar el estado de una tarea (para el drag-and-drop)
export async function PUT(request: Request) {
    try {
        const { id, status } = await request.json();
        if (!id || !status) {
            return NextResponse.json({ message: 'ID y nuevo estado son requeridos' }, { status: 400 });
        }
        await sql`UPDATE tasks SET status = ${status} WHERE id = ${Number(id)}`;
        return NextResponse.json({ message: 'Tarea actualizada con éxito' }, { status: 200 });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json({ message: 'Error al actualizar la tarea', error: errorMessage }, { status: 500 });
    }
}

// Eliminar una tarea
export async function DELETE(request: Request) {
    try {
        const { id } = await request.json();
        if (!id) {
            return NextResponse.json({ message: 'El ID de la tarea es requerido' }, { status: 400 });
        }
        await sql`DELETE FROM tasks WHERE id = ${Number(id)}`;
        return NextResponse.json({ message: 'Tarea eliminada con éxito' }, { status: 200 });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json({ message: 'Error al eliminar la tarea', error: errorMessage }, { status: 500 });
    }
}

