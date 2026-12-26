<?php
if (!defined('ABSPATH')) { exit; }
get_header();
while (have_posts()) : the_post(); ?>
<div class="tcdt-page">
    <nav class="tcdt-breadcrumb" aria-label="Breadcrumb"><a href="<?php echo esc_url(home_url('/')); ?>">Home</a><span aria-hidden="true">/</span><?php if ('hub' !== tcdt_kind()) : ?><a href="<?php echo esc_url(home_url('/tools/')); ?>">Developer tools</a><span aria-hidden="true">/</span><?php endif; ?><span aria-current="page"><?php the_title(); ?></span></nav>
    <header class="tcdt-heading"><span class="tcdt-eyebrow">TITAN CODES · FREE DEVELOPER TOOLS</span><h1><?php the_title(); ?></h1></header>
    <?php the_content(); ?>
</div>
<?php endwhile;
get_footer();
