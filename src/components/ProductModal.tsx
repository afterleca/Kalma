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
  const [selectedImage, setSelectedImage] = useState(product?.image || '');
  const [selectedColor, setSelectedColor] = useState(product?.colors[0]?.name || '');
  const [selectedSize, setSelectedSize] = useState(product?.sizes[0] || 'M');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'details' | 'fabric' | 'care'>('details');
  const [scanKey, setScanKey] = useState(0);

  useEffect(() => {
    if (product && isOpen) {
      setSelectedImage(product.image);
      setSelectedColor(product.colors[0]?.name || '');
      setSelectedSize(product.sizes[0] || 'M');
      setQuantity(1);
      setActiveTab('details');
      setScanKey((k) => k + 1);
    }
  }, [product, isOpen]);

  const handleAdd = () => {
    if (!product) return;
    playAddedToCartTone();
    onAddToCart(product, selectedColor, selectedSize, quantity);
  };

  const activeColorHex = product?.colors.find(c => c.name === selectedColor)?.hex || '#16382b';

  return (
    <AnimatePresence>
      {isOpen && product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/88 backdrop-blur-md overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 290, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl frosted-emerald-dock shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-title"
          >
            {/* Animated Corner Calibration Ticks */}
            <motion.span
              initial={{ x: -10, y: -10, opacity: 0 }}
              animate={{ x: 0, y: 0, opacity: 1 }}
              transition={{ delay: 0.12 }}
              className="absolute top-1.5 left-1.5 text-emerald-300 font-mono text-xs pointer-events-none z-30"
            >
              ┌
            </motion.span>
            <motion.span
              initial={{ x: 10, y: -10, opacity: 0 }}
              animate={{ x: 0, y: 0, opacity: 1 }}
              transition={{ delay: 0.12 }}
              className="absolute top-1.5 right-1.5 text-emerald-300 font-mono text-xs pointer-events-none z-30"
            >
              ┐
            </motion.span>

            {/* Top bar */}
            <div className="sticky top-0 z-20 flex items-center justify-between px-6 py-3.5 bg-black/70 border-b border-white/10">
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#9bb0a5] uppercase tracking-wider">
                <span className="text-white font-bold">SPEC.ID: {product.id}</span>
                <span className="text-white/25">/</span>
                <span>{product.category}</span>
              </div>

              <button
                onClick={() => {
                  playTactileClick();
                  onClose();
                }}
                className="btn-frosted !p-1.5 text-[#9bb0a5] hover:text-white cursor-pointer"
                aria-label="Close product view"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              {/* Gallery Left with Single White Optical Calibration Beam */}
              <div className="md:col-span-6 space-y-4">
                <div
                  className="relative aspect-[3/4] w-full border border-white/20 bg-black overflow-hidden"
                  style={{
                    boxShadow: `0 16px 40px -12px ${activeColorHex}`,
                  }}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={selectedImage}
                      initial={{ opacity: 0.4, scale: 1.04 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0.4 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="w-full h-full"
                    >
                      <SafeImage
                        src={selectedImage}
                        alt={product.name}
                        className="w-full h-full object-cover object-center contrast-[1.05]"
                      />
                    </motion.div>
                  </AnimatePresence>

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
                        className={`relative w-18 aspect-square border transition-all cursor-pointer overflow-hidden ${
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
                <div className="pt-2 grid grid-cols-2 gap-3 text-xs font-mono text-[#9bb0a5]">
                  <div className="flex items-center gap-2 p-3 bg-black/50 border border-white/10">
                    <Truck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span className="text-[11px] uppercase">DHL Air Express</span>
                  </div>
                  <div className="flex items-center gap-2 p-3 bg-black/50 border border-white/10">
                    <Shield className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span className="text-[11px] uppercase">Lifetime Warranty</span>
                  </div>
                </div>
              </div>

              {/* Purchase Module Right */}
              <motion.div
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.08, duration: 0.32 }}
                className="md:col-span-6 space-y-6"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#8da397] font-mono uppercase tracking-wider mb-1">
                    <span>{product.origin}</span>
                    <span className="text-white font-bold tabular-nums">{product.gsm} GSM Spec</span>
                  </div>

                  <h2 id="product-title" className="font-display text-2xl sm:text-3xl font-medium text-white tracking-tight uppercase">
                    {product.name}
                  </h2>

                  <p className="font-mono text-xl sm:text-2xl font-bold text-white mt-2 tabular-nums">
                    {formatCurrency(product.priceUSD, currency)}
                  </p>
                </div>

                <p className="text-xs sm:text-sm text-[#b2c2b9] leading-relaxed font-normal">
                  {product.description}
                </p>

                {/* Color Selector */}
                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-2">
                    <span className="text-[#8da397] uppercase">Colorway:</span>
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
                        className={`flex items-center gap-2 px-3 py-1.5 text-xs font-mono uppercase transition-all cursor-pointer ${
                          selectedColor === color.name
                            ? 'btn-frosted-light font-bold'
                            : 'btn-frosted text-[#b8ccc2]'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 border border-black/40"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span>{color.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Size Selector */}
                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-2">
                    <span className="text-[#8da397] uppercase">Select Dimension:</span>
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
                        className={`py-2 text-xs font-mono font-bold uppercase transition-all cursor-pointer ${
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
                  <div className="flex items-center bg-black/60 border border-white/15 font-mono text-xs">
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
                    className="btn-frosted-light flex-1 py-3 px-5 font-mono text-xs uppercase tracking-wider font-bold cursor-pointer"
                  >
                    <ShoppingCart className="w-3.5 h-3.5 text-black" />
                    <span>ADD TO CART · {formatCurrency(product.priceUSD * quantity, currency)}</span>
                  </button>

                  <button
                    onClick={() => {
                      playTactileClick();
                      onToggleWishlist(product);
                    }}
                    className={`p-3 transition-colors cursor-pointer ${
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

                  <div className="py-3 text-xs text-[#9bb0a5] leading-relaxed font-mono">
                    {activeTab === 'details' && (
                      <div className="space-y-1">
                        <p><strong className="text-white">Profile:</strong> {product.silhouette}</p>
                        <p><strong className="text-white">Provenance:</strong> Constructed in {product.origin}</p>
                        <p><strong className="text-white">Hardware:</strong> CNC Milled Anodized Alloy</p>
                      </div>
                    )}
                    {activeTab === 'fabric' && (
                      <div className="space-y-1">
                        <p><strong className="text-white">Material:</strong> {product.fabric}</p>
                        <p><strong className="text-white">Weight Density:</strong> {product.gsm} GSM</p>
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
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
