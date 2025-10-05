import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

async function ensureTablesExist() {
  await sql`
    CREATE TABLE IF NOT EXISTS projects (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS tasks (
      id SERIAL PRIMARY KEY,
      project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      status VARCHAR(50) NOT NULL CHECK (status IN ('todo', 'inprogress', 'done')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
}

// Obtener todos los proyectos
export async function GET() {
  try {
    await ensureTablesExist();
    const projects = await sql`SELECT * FROM projects ORDER BY created_at DESC`;
    return NextResponse.json(projects, { status: 200 });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ message: 'Error al obtener proyectos', error: errorMessage }, { status: 500 });
  }
}

// Crear un nuevo proyecto
export async function POST(request: Request) {
  try {
    await ensureTablesExist();
    const { name } = await request.json();
    if (!name) {
      return NextResponse.json({ message: 'El nombre del proyecto es requerido' }, { status: 400 });
    }
    await sql`INSERT INTO projects (name) VALUES (${name})`;
    return NextResponse.json({ message: 'Proyecto creado con éxito' }, { status: 201 });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ message: 'Error al crear el proyecto', error: errorMessage }, { status: 500 });
  }
}

// --- NUEVO: Handler para eliminar un proyecto ---
export async function DELETE(request: Request) {
    try {
      const { id } = await request.json();
      if (!id) {
        return NextResponse.json({ message: 'El ID del proyecto es requerido' }, { status: 400 });
      }
      // Al eliminar un proyecto, las tareas asociadas se eliminan en cascada.
      await sql`DELETE FROM projects WHERE id = ${Number(id)}`;
      return NextResponse.json({ message: 'Proyecto eliminado con éxito' }, { status: 200 });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      return NextResponse.json({ message: 'Error al eliminar el proyecto', error: errorMessage }, { status: 500 });
    }
}

