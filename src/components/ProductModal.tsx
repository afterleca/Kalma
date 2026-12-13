import React, { useState, useEffect } from 'react';
import { X, Heart, Shield, Ruler, Truck, ShoppingCart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product, Currency } from '../types';
import { formatCurrency } from '../utils/shopLogic';
import { playTactileClick, playAddedToCartTone } from '../utils/audio';
import { SafeImage } from './SafeImage';

interface ProductModalProps {
  product: Product | null;
  currency: Currency;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, color: string, size: string, quantity: number) => void;
  isWishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
  onOpenSizeGuide: () => void;
}

const ProductModalInner: React.FC<{
  product: Product;
  currency: Currency;
  onClose: () => void;
  onAddToCart: (product: Product, color: string, size: string, quantity: number) => void;
  isWishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
  onOpenSizeGuide: () => void;
}> = ({
  product,
  currency,
  onClose,
  onAddToCart,
  isWishlisted,
  onToggleWishlist,
  onOpenSizeGuide,
}) => {
  const [selectedImage, setSelectedImage] = useState(product.image);
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name || '');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'M');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'details' | 'fabric' | 'care'>('details');
  const [scanKey, setScanKey] = useState(0);

  const handleAdd = () => {
    playAddedToCartTone();
    onAddToCart(product, selectedColor, selectedSize, quantity);
  };

  const activeColorHex = product.colors.find(c => c.name === selectedColor)?.hex || '#16382b';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.965, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: 8 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      onClick={(e) => e.stopPropagation()}
      className="relative w-full max-w-4xl glossy-obsidian-panel rounded-3xl overflow-hidden my-auto max-h-[90vh] flex flex-col overscroll-contain touch-pan-y will-change-[transform,opacity]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-title"
    >
      {/* Top bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between px-6 py-3.5 bg-black/70 border-b border-white/14">
        <div className="flex items-center gap-2 text-[11px] font-mono text-[#9bb0a5] uppercase tracking-wider">
          <span className="text-white font-semibold">{product.id}</span>
          <span className="text-white/25">·</span>
          <span>{product.category}</span>
        </div>

        <button
          onClick={() => {
            playTactileClick();
            onClose();
          }}
          className="btn-frosted rounded-xl !p-1.5 text-[#9bb0a5] hover:text-white cursor-pointer"
          aria-label="Close product view"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Modal Body */}
      <div className="relative z-10 p-4 sm:p-7 overflow-y-auto overscroll-contain touch-pan-y grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8 items-start">
        {/* Gallery Left with Single White Optical Calibration Beam */}
        <div className="md:col-span-6 space-y-3.5">
          <div
            className="relative aspect-square w-full rounded-3xl border border-white/15 bg-black overflow-hidden"
            style={{
              boxShadow: `0 16px 40px -12px ${activeColorHex}`,
            }}
          >
            <motion.div
              key={selectedImage}
              initial={{ opacity: 0.65, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full will-change-[transform,opacity]"
            >
              <SafeImage
                src={selectedImage}
                alt={product.name}
                className="w-full h-full object-cover object-center contrast-[1.05]"
              />
            </motion.div>

            {/* Single-pass Optical Calibration Scanline on Open / Image Switch */}
            <div
              key={scanKey}
              className="absolute inset-x-0 top-0 h-1 bg-white shadow-[0_0_20px_rgba(255,255,255,0.95)] animate-modal-scan pointer-events-none z-20"
            />
          </div>

          {/* Gallery Thumbnails */}
          {product.gallery.length > 1 && (
            <div className="flex items-center gap-2.5">
              {product.gallery.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    playTactileClick();
                    setSelectedImage(img);
                    setScanKey((k) => k + 1);
                  }}
                  className={`relative w-18 aspect-square rounded-xl border transition-[transform,opacity,border-color] duration-200 cursor-pointer overflow-hidden ${
                    selectedImage === img ? 'border-white scale-105' : 'border-white/20 opacity-60 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Technical Trust Strip */}
          <div className="pt-2 grid grid-cols-2 gap-3 text-xs font-mono text-[#a6bbb0]">
            <div className="flex items-center gap-2 p-3 glossy-obsidian-well rounded-xl">
              <Truck className="w-4 h-4 text-emerald-300 shrink-0" />
              <span className="text-xs uppercase">DHL Air Express</span>
            </div>
            <div className="flex items-center gap-2 p-3 glossy-obsidian-well rounded-xl">
              <Shield className="w-4 h-4 text-emerald-300 shrink-0" />
              <span className="text-xs uppercase">Lifetime Warranty</span>
            </div>
          </div>
        </div>

        {/* Purchase Module Right */}
        <div className="md:col-span-6 space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs text-[#95ab9f] font-mono uppercase tracking-wider mb-1.5">
              <span>{product.origin}</span>
              <span className="text-white font-bold tabular-nums">{product.gsm} GSM Spec</span>
            </div>

                  <h2 id="product-title" className="font-display text-2xl sm:text-[32px] font-semibold text-white tracking-tight leading-tight">
                    {product.name}
                  </h2>

                  <p className="font-mono text-xl sm:text-2xl font-bold text-white mt-2 tabular-nums">
                    {formatCurrency(product.priceUSD, currency)}
                  </p>
                </div>

                <p className="text-[15px] sm:text-base text-[#c2d1c9] leading-[1.7] font-sans">
                  {product.description}
                </p>

                {/* Color Selector */}
                <div>
                  <div className="flex items-center justify-between text-[13px] font-mono mb-2.5">
                    <span className="text-[#95ab9f] uppercase">Colorway:</span>
                    <span className="text-white font-bold uppercase">{selectedColor}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map(color => (
                      <button
                        key={color.name}
                        onClick={() => {
                          playTactileClick();
                          setSelectedColor(color.name);
                        }}
                        className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-mono uppercase transition-colors cursor-pointer ${
                          selectedColor === color.name
                            ? 'btn-frosted-light font-bold'
                            : 'btn-frosted text-[#b8ccc2]'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-sm border border-black/40"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span>{color.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Size Selector */}
                <div>
                  <div className="flex items-center justify-between text-[13px] font-mono mb-2.5">
                    <span className="text-[#95ab9f] uppercase">Select Dimension:</span>
                    <button
                      onClick={() => {
                        playTactileClick();
                        onOpenSizeGuide();
                      }}
                      className="flex items-center gap-1 text-emerald-300 hover:text-white hover:underline cursor-pointer"
                    >
                      <Ruler className="w-3.5 h-3.5" />
                      <span>DIMENSION CHART</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {product.sizes.map(size => (
                      <button
                        key={size}
                        onClick={() => {
                          playTactileClick();
                          setSelectedSize(size);
                        }}
                        className={`py-2 rounded-xl text-xs font-mono font-bold uppercase transition-colors cursor-pointer ${
                          selectedSize === size
                            ? 'btn-frosted-light'
                            : 'btn-frosted text-[#b8ccc2]'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantity Stepper & Frosted Add to Cart CTA */}
                <div className="flex items-center gap-2 pt-2">
                  <div className="flex items-center glossy-obsidian-well rounded-xl font-mono text-xs overflow-hidden">
                    <button
                      onClick={() => {
                        playTactileClick();
                        setQuantity(Math.max(1, quantity - 1));
                      }}
                      className="px-3 py-3 text-[#9bb0a5] hover:text-white transition-colors cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      -
                    </button>
                    <span className="px-3 py-3 text-white font-bold tabular-nums">{quantity}</span>
                    <button
                      onClick={() => {
                        playTactileClick();
                        setQuantity(quantity + 1);
                      }}
                      className="px-3 py-3 text-[#9bb0a5] hover:text-white transition-colors cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={handleAdd}
                    className="btn-frosted-light rounded-xl flex-1 py-3 px-5 font-mono text-xs uppercase tracking-wider font-bold cursor-pointer"
                  >
                    <ShoppingCart className="w-3.5 h-3.5 text-black" />
                    <span>ADD TO CART · {formatCurrency(product.priceUSD * quantity, currency)}</span>
                  </button>

                  <button
                    onClick={() => {
                      playTactileClick();
                      onToggleWishlist(product);
                    }}
                    className={`p-3 rounded-xl transition-colors cursor-pointer ${
                      isWishlisted
                        ? 'btn-frosted-light'
                        : 'btn-frosted text-[#b8ccc2]'
                    }`}
                    aria-label="Toggle wishlist"
                  >
                    <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                  </button>
                </div>

                {/* Spec Tabs */}
                <div className="pt-4 border-t border-white/10">
                  <div className="flex border-b border-white/10 text-xs font-mono">
                    <button
                      onClick={() => setActiveTab('details')}
                      className={`pb-2 mr-6 uppercase transition-colors border-b-2 cursor-pointer ${
                        activeTab === 'details'
                          ? 'border-emerald-400 text-white font-bold'
                          : 'border-transparent text-[#7d9187] hover:text-white'
                      }`}
                    >
                      Architecture
                    </button>
                    <button
                      onClick={() => setActiveTab('fabric')}
                      className={`pb-2 mr-6 uppercase transition-colors border-b-2 cursor-pointer ${
                        activeTab === 'fabric'
                          ? 'border-emerald-400 text-white font-bold'
                          : 'border-transparent text-[#7d9187] hover:text-white'
                      }`}
                    >
                      Textiles
                    </button>
                    <button
                      onClick={() => setActiveTab('care')}
                      className={`pb-2 uppercase transition-colors border-b-2 cursor-pointer ${
                        activeTab === 'care'
                          ? 'border-emerald-400 text-white font-bold'
                          : 'border-transparent text-[#7d9187] hover:text-white'
                      }`}
                    >
                      Care Protocol
                    </button>
                  </div>

                  <div className="py-3 text-sm text-[#9bb0a5] leading-relaxed font-sans">
                    {activeTab === 'details' && (
                      <div className="space-y-1.5">
                        <p><strong className="text-white font-medium">Profile:</strong> {product.silhouette}</p>
                        <p><strong className="text-white font-medium">Provenance:</strong> Constructed in {product.origin}</p>
                        <p><strong className="text-white font-medium">Hardware:</strong> CNC Milled Anodized Alloy</p>
                      </div>
                    )}
                    {activeTab === 'fabric' && (
                      <div className="space-y-1.5">
                        <p><strong className="text-white font-medium">Material:</strong> {product.fabric}</p>
                        <p><strong className="text-white font-medium">Weight Density:</strong> {product.gsm} GSM</p>
                      </div>
                    )}
                    {activeTab === 'care' && (
                      <ul className="list-disc list-inside space-y-1 text-[#8da397]">
                        {product.care.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
        </div>
      </div>
    </motion.div>
  );
};

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  currency,
  isOpen,
  onClose,
  onAddToCart,
  isWishlisted,
  onToggleWishlist,
  onOpenSizeGuide,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/62 backdrop-blur-md overflow-hidden touch-none overscroll-none"
          onClick={onClose}
        >
          <ProductModalInner
            key={product.id}
            product={product}
            currency={currency}
            onClose={onClose}
            onAddToCart={onAddToCart}
            isWishlisted={isWishlisted}
            onToggleWishlist={onToggleWishlist}
            onOpenSizeGuide={onOpenSizeGuide}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
