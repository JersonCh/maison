import { useStore } from "@nanostores/react";
import {
    $isMobileMenuOpen,
    closeMobileMenu,
    $toastMessage,
} from "@/features/cart/cartStore";
import Icon from "@/components/ui/Icon";

const perfumeLinks = [
    { label: "Ver todos los perfumes", href: "/perfumes" },
    { label: "Hombre", href: "/perfumes?genero=Hombre" },
    { label: "Mujer", href: "/perfumes?genero=Mujer" },
    { label: "Unisex", href: "/perfumes?genero=Unisex" },
];

const collectionChips = [
    { label: "Diseñador", href: "/perfumes?tipo=disenador" },
    { label: "Árabes", href: "/perfumes?tipo=arabe" },
    { label: "Nichos", href: "/perfumes?tipo=nicho" },
    { label: "Decants", href: "/perfumes?formato=decant" },
    { label: "Testers", href: "/perfumes?formato=tester" },
];

const maisonLinks = [
    { label: "Nosotros", href: "/nosotros" },
    { label: "Envíos y pagos", href: "/envios" },
    { label: "Preguntas frecuentes", href: "/faq" },
    { label: "Contacto", href: "/contacto" },
    { label: "Acceso administrativo", href: "/admin" },
];

export default function MobileDrawer() {
    const isOpen = useStore($isMobileMenuOpen);
    const toast = useStore($toastMessage);

    return (
        <>
            <div className={`mobile-drawer ${isOpen ? "open" : ""}`}>
                <div className="drawer-top">
                    <img src="/assets/brand/maison-logo.jpeg" alt="Maison des Parfums" />
                    <button
                        onClick={closeMobileMenu}
                        aria-label="Cerrar menú"
                        type="button"
                    >
                        <Icon name="close" />
                    </button>
                </div>

                <a
                    href="/"
                    onClick={closeMobileMenu}
                    className="mobile-drawer-link"
                >
                    Inicio
                    <Icon name="arrow" />
                </a>

                <div className="mobile-drawer-group">
                    <p className="mobile-drawer-heading">Perfumería</p>
                    {perfumeLinks.map((item) => (
                        <a
                            key={item.href}
                            href={item.href}
                            onClick={closeMobileMenu}
                            className="mobile-drawer-link"
                        >
                            {item.label}
                            <Icon name="arrow" />
                        </a>
                    ))}
                    <div className="mobile-drawer-chips">
                        {collectionChips.map((chip) => (
                            <a
                                key={chip.href}
                                href={chip.href}
                                onClick={closeMobileMenu}
                                className="mobile-drawer-chip"
                            >
                                {chip.label}
                            </a>
                        ))}
                    </div>
                </div>

                <div className="mobile-drawer-group">
                    <p className="mobile-drawer-heading">Cosméticos</p>
                    <a
                        href="/cosmeticos"
                        onClick={closeMobileMenu}
                        className="mobile-drawer-link"
                    >
                        Ver cosméticos
                        <Icon name="arrow" />
                    </a>
                </div>

                <div className="mobile-drawer-group">
                    <p className="mobile-drawer-heading">La Maison</p>
                    {maisonLinks.map((item) => (
                        <a
                            key={item.href}
                            href={item.href}
                            onClick={closeMobileMenu}
                            className="mobile-drawer-link"
                        >
                            {item.label}
                            <Icon name="arrow" />
                        </a>
                    ))}
                </div>
            </div>

            {isOpen && (
                <button
                    className="scrim"
                    onClick={closeMobileMenu}
                    aria-label="Cerrar menú"
                    type="button"
                />
            )}

            {toast && (
                <div className="toast">
                    <Icon name="check" />
                    {toast}
                </div>
            )}
        </>
    );
}
