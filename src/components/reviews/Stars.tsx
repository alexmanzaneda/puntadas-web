import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStar as faStarEmpty } from '@fortawesome/free-regular-svg-icons';
import { faStar } from '@fortawesome/free-solid-svg-icons';

// Puntuación de una reseña, solo para leer (para elegirla: StarPicker en ReviewForm)
export default function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating} de 5 estrellas`} className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <FontAwesomeIcon key={n} icon={n <= rating ? faStar : faStarEmpty} className="text-[1.125rem]" />
      ))}
    </span>
  );
}
