<?php

declare(strict_types=1);

namespace App\EventListener;

use App\Entity\User;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\Security\Core\User\UserInterface;

#[AsEventListener(event: KernelEvents::REQUEST, priority: -10)]
final class RoutesListener
{
    private Request $request;
    private ?UserInterface $user;

    public function __construct(
        private Security $security,
    ) {
    }

    public function __invoke(RequestEvent $event): void
    {
        if (!$event->isMainRequest()) {
            return;
        }

        if ($this->security->isGranted('ROLE_ADMIN')) {
            return;
        }

        $this->user = $this->security->getUser();
        $this->request = $event->getRequest();
        $route = $this->request->attributes->get('_route');

        if (str_starts_with($route, 'app_s3')) {
            $this->checkS3Routes();
        }
    }

    private function checkS3Routes(): void
    {
        /** @var User $user */
        $user = $this->user;

        $pattern = "{$_ENV['APP_ENV']}\/{$user->getName()}";
        $content = json_decode($this->request->getContent(), true) ?? $this->request->request->all();

        foreach ($content as $key => $value) {
            if (!str_contains(strtolower($key), 'path')) {
                continue;
            }

            $result = preg_match("/^{$pattern}\//", $value, $matches);
            if (!$result) {
                throw new BadRequestHttpException('Erreur');
            }
        }
    }
}
