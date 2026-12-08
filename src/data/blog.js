export const articulosBlog = [
  {
    slug: 'produccion-de-muebles',
    categoria: 'Producción',
    titulo: 'Producción de muebles en Maderas Finas',
    resumen: 'Conoce cómo Maderas Finas organiza sus distintas líneas de producción para fabricar sus muebles.',
    imagen: '/img/blog/blog_1.jpg',
    textoAlternativo: 'Producción de muebles de Maderas Finas',
    secciones: [
      {
        titulo: 'Del diseño a la fabricación',
        parrafos: [
          'La fabricación de un mueble comienza con la definición de sus medidas, materiales y terminaciones. Una planificación clara permite preparar las piezas y coordinar cada etapa del trabajo.',
          'Después se selecciona y prepara la madera. Las piezas se cortan según las dimensiones del diseño y se revisan antes de pasar al ensamblaje.'
        ]
      },
      {
        titulo: 'Ensamblaje y terminaciones',
        parrafos: [
          'Durante el ensamblaje se unen las piezas y se comprueba que la estructura mantenga sus medidas y estabilidad. Luego, el lijado y las terminaciones dejan las superficies listas para su uso.',
          'Antes de embalar, se realiza una revisión final del producto. El objetivo es entregar un mueble bien terminado y preparado para su despacho.'
        ]
      }
    ]
  },
  {
    slug: 'lineas-de-produccion',
    categoria: 'Nuestro trabajo',
    titulo: 'Las líneas de producción',
    resumen: 'Conoce las etapas de corte, ensamblaje, acabado y embalaje presentes en la fábrica.',
    imagen: '/img/blog/blog_2.jpg',
    textoAlternativo: 'Líneas de producción de Maderas Finas',
    secciones: [
      {
        titulo: 'Corte y preparación',
        parrafos: [
          'La línea de corte prepara las piezas que formarán cada mueble. En esta etapa se respetan las medidas definidas para que las partes puedan ensamblarse correctamente.',
          'Una vez cortada la madera, las piezas se ordenan y pasan a la etapa siguiente de acuerdo con el modelo que se está fabricando.'
        ]
      },
      {
        titulo: 'Ensamblaje, acabado y embalaje',
        parrafos: [
          'En ensamblaje se construye la estructura del mueble. Después, la línea de acabado realiza el lijado y aplica las terminaciones previstas para el producto.',
          'Finalmente, el equipo revisa y embala el mueble para protegerlo durante su almacenamiento y despacho.'
        ]
      }
    ]
  }
];

export const obtenerArticuloBlog = slug =>
  articulosBlog.find(articulo => articulo.slug === slug) || null;
