// Implementación de los patrones solicitados en README.md
// - Command: undo/redo para operaciones sobre el gestor
// - Strategy: diferentes algoritmos de filtrado de tareas
// - Decorator: agregar notificaciones (email, calendario) a tareas

class CommandManager {
  constructor() {
    this.pilaUndo = [];
    this.pilaRedo = [];
  }

  execute(command) {
    const result = command.do();
    this.pilaUndo.push(command);
    this.pilaRedo = [];
    return result;
  }

  undo() {
    const cmd = this.pilaUndo.pop();
    if (!cmd) return null;
    const result = cmd.undo();
    this.pilaRedo.push(cmd);
    return result;
  }

  redo() {
    const cmd = this.pilaRedo.pop();
    if (!cmd) return null;
    const result = cmd.do();
    this.pilaUndo.push(cmd);
    return result;
  }
}

// Comandos
class CrearTareaCommand {
  constructor(gestor, tipo, datos) {
    this.gestor = gestor;
    this.tipo = tipo;
    this.datos = datos;
    this.tareaCreada = null;
  }

  do() {
    this.tareaCreada = this.gestor.crearTarea(this.tipo, this.datos);
    return this.tareaCreada;
  }

  undo() {
    if (!this.tareaCreada) return false;
    return this.gestor.eliminarTarea(this.tareaCreada.id);
  }
}

class ActualizarTareaCommand {
  constructor(gestor, id, cambios) {
    this.gestor = gestor;
    this.id = id;
    this.cambios = cambios;
    this.prev = null;
  }

  do() {
    const tarea = this.gestor.obtenerTarea(this.id);
    if (!tarea) return false;
    // guardar snapshot previo (copia superficial)
    this.prev = Object.assign({}, tarea);
    return this.gestor.actualizarTarea(this.id, this.cambios);
  }

  undo() {
    if (!this.prev) return false;
    return this.gestor.actualizarTarea(this.id, this.prev);
  }
}

// Strategy: filtro de tareas
class TaskFilter {
  constructor(strategy) {
    this.strategy = strategy; // función que recibe array de tareas y devuelve filtrado
  }

  setStrategy(strategy) {
    this.strategy = strategy;
  }

  apply(gestor) {
    const tareas = gestor ? gestor.obtenerTareas() : [];
    return this.strategy(tareas);
  }
}

const strategies = {
  byPriority: (prioridad) => (tareas) => tareas.filter(t => t.prioridad === prioridad),
  byType: (tipo) => (tareas) => tareas.filter(t => t.tipo === tipo),
  byOverdue: () => (tareas) => tareas.filter(t => {
    if (!t.fechaLimite) return false;
    return new Date() > new Date(t.fechaLimite) && !t.completada;
  })
};

// Decorator: envolver una tarea para agregar notificaciones
function decorateWithEmail(tarea) {
  if (!tarea) return tarea;
  if (!tarea._originalCompletar) {
    tarea._originalCompletar = tarea.completar ? tarea.completar.bind(tarea) : null;
    tarea.completar = function() {
      const res = tarea._originalCompletar ? tarea._originalCompletar() : (tarea.completada = true);
      console.log(`[Email] Notificación enviada para tarea: ${tarea.titulo || tarea.id}`);
      return res;
    };
  }
  return tarea;
}

function decorateWithCalendar(tarea) {
  if (!tarea) return tarea;
  if (!tarea._originalCompletarForCalendar) {
    tarea._originalCompletarForCalendar = tarea.completar ? tarea.completar.bind(tarea) : null;
    tarea.completar = function() {
      const res = tarea._originalCompletarForCalendar ? tarea._originalCompletarForCalendar() : (tarea.completada = true);
      console.log(`[Calendar] Entrada agregada al calendario para tarea: ${tarea.titulo || tarea.id}`);
      return res;
    };
  }
  return tarea;
}

module.exports = {
  CommandManager,
  CrearTareaCommand,
  ActualizarTareaCommand,
  TaskFilter,
  strategies,
  decorateWithEmail,
  decorateWithCalendar
};
