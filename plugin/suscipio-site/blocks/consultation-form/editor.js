( ( blocks, element, blockEditor, components, ServerSideRender, i18n ) => {
	const el = element.createElement;
	const { __ } = i18n;
	blocks.registerBlockType( 'suscipio/consultation-form', {
		edit: ( { attributes, setAttributes } ) =>
			el( element.Fragment, null,
				el( blockEditor.InspectorControls, null,
					el( components.PanelBody, { title: __( 'Button', 'suscipio-site' ) },
						el( components.TextControl, {
							label: __( 'Button text', 'suscipio-site' ),
							value: attributes.submitLabel,
							onChange: ( submitLabel ) => setAttributes( { submitLabel } ),
							__next40pxDefaultSize: true,
							__nextHasNoMarginBottom: true,
						} )
					)
				),
				el( 'div', blockEditor.useBlockProps(),
					el( components.Disabled, null, el( ServerSideRender, { block: 'suscipio/consultation-form', attributes } ) )
				)
			),
		save: () => null,
	} );
} )( window.wp.blocks, window.wp.element, window.wp.blockEditor, window.wp.components, window.wp.serverSideRender, window.wp.i18n );
