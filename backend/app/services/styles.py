from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List

from app.schemas.common_schema import AsciiStyle, StyleInfo


@dataclass(frozen=True)
class StyleDefinition:
    id: AsciiStyle
    name: str
    description: str
    ramp: str
    foreground: str
    background: str
    uses_source_color: bool
    color_mode: str  # "mono", "source", "matrix", "cyberpunk", "retro", "gradient_cool"
    accent_color: str


DENSE_GRADIENT_RAMP = (
    "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. "
)

STYLE_REGISTRY: Dict[AsciiStyle, StyleDefinition] = {
    AsciiStyle.classic: StyleDefinition(
        id=AsciiStyle.classic,
        name="Classic",
        description="Balanced grayscale character mapping with crisp monochrome contrast.",
        ramp="@%#*+=-:. ",
        foreground="#F5F5F5",
        background="#08090D",
        uses_source_color=False,
        color_mode="mono",
        accent_color="#F5F5F5",
    ),
    AsciiStyle.colored: StyleDefinition(
        id=AsciiStyle.colored,
        name="Colored",
        description="Preserves source RGB tones on each individual character.",
        ramp="@%#*+=-:. ",
        foreground="#FFFFFF",
        background="#08090D",
        uses_source_color=True,
        color_mode="source",
        accent_color="#00D9FF",
    ),
    AsciiStyle.matrix: StyleDefinition(
        id=AsciiStyle.matrix,
        name="Matrix",
        description="Phosphor digital rain green with luminance-scaled terminal glow.",
        ramp="01#@%*+=:. ",
        foreground="#39FF6F",
        background="#030A05",
        uses_source_color=False,
        color_mode="matrix",
        accent_color="#A3FF6F",
    ),
    AsciiStyle.cyberpunk: StyleDefinition(
        id=AsciiStyle.cyberpunk,
        name="Cyberpunk",
        description="Electric cyan, magenta, and ultraviolet gradient character shading.",
        ramp="@#%$*+=-:. ",
        foreground="#00D9FF",
        background="#080512",
        uses_source_color=False,
        color_mode="cyberpunk",
        accent_color="#A855F7",
    ),
    AsciiStyle.gradient: StyleDefinition(
        id=AsciiStyle.gradient,
        name="Gradient",
        description="High-density 70-character ramp for smooth tonal transitions.",
        ramp=DENSE_GRADIENT_RAMP,
        foreground="#E2F1FF",
        background="#08090D",
        uses_source_color=False,
        color_mode="gradient_cool",
        accent_color="#7DD3FC",
    ),
    AsciiStyle.minimal: StyleDefinition(
        id=AsciiStyle.minimal,
        name="Minimal",
        description="Ultra-clean 6-character palette with stark architectural clarity.",
        ramp="@#+=. ",
        foreground="#F0F2F5",
        background="#08090D",
        uses_source_color=False,
        color_mode="mono",
        accent_color="#CBD5E1",
    ),
    AsciiStyle.blocks: StyleDefinition(
        id=AsciiStyle.blocks,
        name="Blocks",
        description="Unicode block density glyphs for bold halftone shading.",
        ramp="█▓▒░ ",
        foreground="#A3FF6F",
        background="#08090D",
        uses_source_color=False,
        color_mode="mono",
        accent_color="#A3FF6F",
    ),
    AsciiStyle.binary: StyleDefinition(
        id=AsciiStyle.binary,
        name="Binary",
        description="Pure 0 and 1 digital representation weighted by pixel luminance.",
        ramp="10",
        foreground="#00D9FF",
        background="#05080D",
        uses_source_color=False,
        color_mode="binary",
        accent_color="#00D9FF",
    ),
    AsciiStyle.retro: StyleDefinition(
        id=AsciiStyle.retro,
        name="Retro Terminal",
        description="Vintage CRT amber phosphor shading with warm nostalgic glow.",
        ramp="@%#*+=-:. ",
        foreground="#FFB000",
        background="#0C0802",
        uses_source_color=False,
        color_mode="retro",
        accent_color="#FFB000",
    ),
    AsciiStyle.custom: StyleDefinition(
        id=AsciiStyle.custom,
        name="Custom",
        description="Supply your own custom character ramp and color palette.",
        ramp="@%#*+=-:. ",
        foreground="#A3FF6F",
        background="#08090D",
        uses_source_color=False,
        color_mode="mono",
        accent_color="#A855F7",
    ),
}


def get_style_definition(style: AsciiStyle) -> StyleDefinition:
    return STYLE_REGISTRY[style]


def list_style_info() -> List[StyleInfo]:
    return [
        StyleInfo(
            id=s.id,
            name=s.name,
            description=s.description,
            default_ramp=s.ramp,
            default_fg=s.foreground,
            default_bg=s.background,
            uses_source_color=s.uses_source_color,
            accent_color=s.accent_color,
        )
        for s in STYLE_REGISTRY.values()
    ]
