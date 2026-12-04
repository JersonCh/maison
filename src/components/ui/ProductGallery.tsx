interface Props {
  gallery: string[];
  selectedImage: string;
  onSelectImage: (img: string) => void;
  alt: string;
}

export default function ProductGallery({
  gallery,
  selectedImage,
  onSelectImage,
  alt,
}: Readonly<Props>) {
  return (
    <div className="gallery">
      <div className="thumbs">
        {gallery.map((img, i) => (
          <button
            type="button"
            className={selectedImage === img ? "active" : ""}
            onClick={() => onSelectImage(img)}
            key={`${img}-${i}`}
            aria-label={`Ver imagen ${i + 1}`}
          >
            <img
              src={img}
              alt=""
              width="80"
              height="80"
              loading="lazy"
              decoding="async"
            />
          </button>
        ))}
      </div>
      <div className="main-image">
        <span>Original garantizado</span>
        <img
          src={selectedImage}
          alt={alt}
          width="600"
          height="600"
          decoding="async"
        />
      </div>
    </div>
  );
}
