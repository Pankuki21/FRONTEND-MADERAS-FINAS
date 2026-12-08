import { Link, Navigate, useParams } from 'react-router-dom';
import { obtenerArticuloBlog } from '../data/blog';

export default function BlogDetalle() {
  const { slug } = useParams();
  const articulo = obtenerArticuloBlog(slug);

  if (!articulo) {
    return <Navigate to="/#blog" replace />;
  }

  return (
    <section className="container py-5">
      <Link to="/#blog" className="btn btn-outline-madera mb-4">
        Volver al blog
      </Link>

      <article className="card blog-card shadow-sm mx-auto" style={{ maxWidth: '900px' }}>
        <img
          className="card-img-top"
          src={articulo.imagen}
          alt={articulo.textoAlternativo}
        />

        <div className="card-body p-4 p-md-5">
          <p className="eyebrow mb-2">{articulo.categoria}</p>
          <h1 className="display-5 fw-bold mb-3">{articulo.titulo}</h1>
          <p className="lead text-muted mb-4">{articulo.resumen}</p>

          {articulo.secciones.map(seccion => (
            <section className="mb-4" key={seccion.titulo}>
              <h2 className="h3 text-madera mb-3">{seccion.titulo}</h2>
              {seccion.parrafos.map((parrafo, indice) => (
                <p className="lh-lg" key={`${seccion.titulo}-${indice}`}>
                  {parrafo}
                </p>
              ))}
            </section>
          ))}

          <Link to="/#blog" className="btn btn-madera mt-2">
            Ver otras publicaciones
          </Link>
        </div>
      </article>
    </section>
  );
}
