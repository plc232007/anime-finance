/**
 * CharacterSprite
 *
 * Exibe o personagem como imagem PNG (com fundo transparente) se o arquivo
 * existir em /src/assets/characters/<id>.png, caso contrário cai no fallback
 * de emoji. Isso permite ir adicionando as imagens aos poucos.
 *
 * Props:
 *   character  — string: 'naruto' | 'goku' | 'levi' | 'luffy' | 'light'
 *   size       — string: 'sm' | 'md' | 'lg' | 'xl'  (default: 'md')
 *   animation  — string: 'idle' | 'enter' | 'react' | 'none'  (default: 'idle')
 *   className  — string: classes extras
 *   onClick    — function
 */

import { useState } from 'react'

// Tenta importar as imagens. Se o arquivo não existir, o import retorna null
// e o componente usa o fallback de emoji.
const IMAGES = {}
const IMAGE_MODULES = import.meta.glob('../assets/characters/*.png', { eager: true })
Object.entries(IMAGE_MODULES).forEach(([path, mod]) => {
  const name = path.split('/').pop().replace('.png', '')
  IMAGES[name] = mod.default
})

const FALLBACK_EMOJI = {
  naruto: '🍥',
  goku:   '🐉',
  levi:   '⚔️',
  luffy:  '🏴‍☠️',
  light:  '📓',
}

const SIZE_CLASSES = {
  sm:  'w-16 h-16',
  md:  'w-24 h-24',
  lg:  'w-40 h-40',
  xl:  'w-56 h-56',
}

const ANIMATION_CLASSES = {
  idle:  'animate-character-idle',
  enter: 'animate-character-enter',
  react: 'animate-character-react',
  none:  '',
}

export default function CharacterSprite({
  character = 'naruto',
  size = 'md',
  animation = 'idle',
  className = '',
  onClick,
}) {
  const [imgError, setImgError] = useState(false)
  const src = IMAGES[character]
  const hasImage = src && !imgError

  return (
    <div
      className={`
        relative flex items-end justify-center select-none
        ${SIZE_CLASSES[size] || SIZE_CLASSES.md}
        ${ANIMATION_CLASSES[animation] || ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      {hasImage ? (
        <img
          src={src}
          alt={character}
          className="w-full h-full object-contain object-bottom drop-shadow-[0_4px_24px_rgba(139,92,246,0.4)]"
          onError={() => setImgError(true)}
          draggable={false}
        />
      ) : (
        /* Fallback enquanto não há imagem — círculo com emoji */
        <div className="w-full h-full rounded-2xl bg-gradient-card border border-white/10 flex items-center justify-center shadow-glow-purple">
          <span style={{ fontSize: `calc(${size === 'xl' ? '4rem' : size === 'lg' ? '3rem' : size === 'sm' ? '1.5rem' : '2rem'})` }}>
            {FALLBACK_EMOJI[character] || '🧙'}
          </span>
        </div>
      )}
    </div>
  )
}
