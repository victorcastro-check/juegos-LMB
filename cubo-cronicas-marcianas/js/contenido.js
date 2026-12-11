// Contenidos educativos de los paneles holográficos.
// Cada panel: id, titulo (corto, para el holograma), icono, resumen (holograma) y html (lectura completa).

export const NARRACION = [
  'Bienvenido a Marte, viajero.',
  'Estás a punto de descubrir el universo imaginado por Ray Bradbury en Crónicas marcianas.',
  'En estas historias, los seres humanos llegan a nuestro planeta buscando nuevas oportunidades, pero también traen consigo sus conflictos, temores y ambiciones.',
  '¿Qué ocurriría si la humanidad tuviera la oportunidad de comenzar nuevamente en otro planeta?'
];

export const PANELES = [
  {
    id: 'autor',
    titulo: 'RAY BRADBURY',
    icono: '✒',
    resumen: 'El autor · 1920–2012',
    html: `
      <p><strong>Ray Douglas Bradbury</strong> nació en Waukegan, Illinois (Estados Unidos), en 1920, y murió en Los Ángeles en 2012.</p>
      <p>Nunca fue a la universidad: se formó leyendo en bibliotecas públicas, a las que llamaba su verdadera escuela. Comenzó publicando cuentos en revistas populares de ciencia ficción y fantasía, las llamadas <em>pulp</em>.</p>
      <p>Sus obras más conocidas son <em>Crónicas marcianas</em> (1950), <em>El hombre ilustrado</em> (1951), <em>Fahrenheit 451</em> (1953) y <em>El vino del estío</em> (1957).</p>
      <p>Su ciencia ficción es poética: le interesan menos las máquinas que las emociones, los recuerdos y los errores de los seres humanos.</p>
      <p class="dato">🚀 Dato: en 2012, el lugar donde aterrizó el robot <em>Curiosity</em> en Marte fue bautizado por la NASA como <strong>«Bradbury Landing»</strong> en su honor.</p>`
  },
  {
    id: 'contexto',
    titulo: 'PUBLICACIÓN',
    icono: '📅',
    resumen: 'Contexto · 1950',
    html: `
      <p><em>Crónicas marcianas</em> se publicó en Estados Unidos en <strong>1950</strong>. Reúne cuentos que Bradbury había publicado en revistas entre 1946 y 1950, unidos por textos breves que los ordenan como una crónica, de modo que el libro se lee a la vez como colección de relatos y como novela.</p>
      <p>Fue escrita en la <strong>posguerra</strong>: cinco años antes se habían lanzado las bombas atómicas sobre Hiroshima y Nagasaki, y comenzaba la <strong>Guerra Fría</strong>, con el temor constante a una guerra nuclear. En Estados Unidos había segregación racial, censura política y un fuerte auge del consumo.</p>
      <p>En español la publicó la editorial Minotauro (Buenos Aires, 1955), con traducción de Francisco Abelenda y un célebre <strong>prólogo de Jorge Luis Borges</strong>.</p>
      <p class="dato">🗓 Dato: en las ediciones tradicionales la crónica transcurre entre 1999 y 2026. ¡El último relato ocurre en octubre de 2026, este mismo año! (En una edición revisada de 1997, las fechas se trasladaron a 2030–2057).</p>`
  },
  {
    id: 'argumento',
    titulo: 'ARGUMENTO',
    icono: '🪐',
    resumen: 'De qué trata',
    html: `
      <p>El libro narra, en episodios fechados, <strong>la llegada de los seres humanos a Marte y la colonización del planeta</strong>.</p>
      <p>Las <strong>primeras expediciones</strong> fracasan: los marcianos, seres telepáticos de una civilización antigua y refinada, las rechazan, las confunden o las destruyen. En la tercera, los astronautas encuentran una copia exacta de su pueblo natal, habitada por sus familiares muertos: es una trampa creada a partir de sus recuerdos.</p>
      <p>Cuando llega la <strong>cuarta expedición</strong>, casi todos los marcianos han muerto por la varicela que trajeron los terrícolas. Un miembro de la tripulación, Spender, se rebela para defender lo que queda de esa cultura.</p>
      <p>Después llegan los <strong>colonos</strong>: construyen pueblos iguales a los de la Tierra, cambian los nombres de los lugares, plantan árboles y repiten sus viejas costumbres. Pero estalla una <strong>guerra nuclear en la Tierra</strong> y casi todos regresan. Marte queda vacío.</p>
      <p>Al final, una familia que huyó de la Tierra mira su reflejo en un canal marciano y descubre quiénes son ahora los marcianos.</p>`
  },
  {
    id: 'temas',
    titulo: 'TEMAS',
    icono: '💡',
    resumen: 'Grandes ideas',
    html: `
      <ul>
        <li><strong>Colonización y destrucción de culturas:</strong> los terrícolas ocupan un mundo ajeno y borran a sus habitantes, como ocurrió en la conquista de América.</li>
        <li><strong>La repetición de los errores humanos:</strong> los colonos llevan a Marte la codicia, la violencia y la indiferencia de la Tierra.</li>
        <li><strong>El miedo a la autodestrucción:</strong> la guerra nuclear refleja la angustia de la Guerra Fría.</li>
        <li><strong>Nostalgia y memoria:</strong> los personajes buscan reconstruir el hogar perdido, y los recuerdos pueden consolar o engañar.</li>
        <li><strong>Soledad:</strong> muchos personajes terminan aislados en un planeta inmenso y silencioso.</li>
        <li><strong>Racismo y libertad:</strong> un relato muestra a la población afroamericana del sur de Estados Unidos dejando la Tierra en busca de libertad.</li>
        <li><strong>Tecnología y naturaleza:</strong> el progreso técnico no garantiza la sabiduría.</li>
        <li><strong>La identidad y el «otro»:</strong> ¿quién es el extraño, el marciano o el humano?</li>
      </ul>`
  },
  {
    id: 'preguntas',
    titulo: 'PREGUNTAS',
    icono: '❓',
    resumen: 'Comprensión e interpretación',
    html: `
      <div class="pregunta">
        <p><strong>1.</strong> ¿Por qué casi todos los marcianos han desaparecido cuando llegan los colonos? ¿Qué relación puedes establecer entre este hecho y la historia de la conquista de América?</p>
        <details><summary>Ver pista</summary><p>Piensa en las enfermedades que llevaron los europeos a los pueblos originarios y en cómo estas facilitaron la conquista.</p></details>
        <textarea rows="3" placeholder="Escribe tu respuesta…"></textarea>
      </div>
      <div class="pregunta">
        <p><strong>2.</strong> En «La tercera expedición», los astronautas encuentran un pueblo idéntico a su hogar, con sus seres queridos ya fallecidos. ¿Qué revela este episodio sobre el poder de la nostalgia y cómo lo aprovechan los marcianos?</p>
        <details><summary>Ver pista</summary><p>Los marcianos son telépatas: pueden leer los recuerdos y deseos de los visitantes.</p></details>
        <textarea rows="3" placeholder="Escribe tu respuesta…"></textarea>
      </div>
      <div class="pregunta">
        <p><strong>3.</strong> Al final del libro, un padre muestra a sus hijos su reflejo en el agua de un canal y les dice que ellos son ahora los marcianos. ¿Qué significa esa afirmación? ¿Es un final esperanzador, triste o ambas cosas?</p>
        <details><summary>Ver pista</summary><p>Considera qué dejó atrás esa familia y qué oportunidad tiene ahora.</p></details>
        <textarea rows="3" placeholder="Escribe tu respuesta…"></textarea>
      </div>
      <button class="btn-copiar" type="button">Copiar mis respuestas</button>
      <p class="nota">Tus respuestas no se envían a ningún lugar: quedan solo en tu celular mientras la página esté abierta.</p>`
  },
  {
    id: 'reflexion',
    titulo: 'REFLEXIÓN',
    icono: '🌍',
    resumen: 'La humanidad y otros mundos',
    html: `
      <p class="destacado">Si la humanidad pudiera comenzar de nuevo en otro planeta, ¿qué debería dejar atrás y qué debería llevar consigo? ¿Tenemos derecho a ocupar un mundo que no es nuestro?</p>
      <p>Hoy las agencias espaciales y algunas empresas privadas proyectan misiones tripuladas a Marte. Bradbury escribió hace más de setenta años, pero su pregunta sigue abierta: <em>¿llevaremos nuestras virtudes o nuestros conflictos?</em></p>
      <div class="pregunta">
        <textarea rows="5" placeholder="Escribe tu reflexión…"></textarea>
      </div>
      <button class="btn-copiar" type="button">Copiar mi reflexión</button>`
  }
];
